import { NextResponse } from "next/server";
import {
  applyPreventiveDoseByVet,
  insertPreventiveItemByVet,
  insertVisitByVet,
  updatePreventiveItemByVet,
} from "@/lib/db/queries-pet-medical";
import { notifyTutorPetVisit } from "@/lib/alerts/notify-tutor-pet-visit";
import { isUuid } from "@/lib/pet-medical";
import {
  parseNextVisit,
  parseVisitApplications,
  parseVisitBody,
} from "@/lib/pet-visit-validate";
import { withApi } from "@/lib/api/with-api";

type RouteContext = { params: Promise<{ token: string }> };

/** Veterinario registra una visita (con notificación al tutor). */
export const POST = withApi(
  { rateLimit: "alerts" },
  async (request, context) => {
    const { token } = await (context.params as RouteContext["params"]);

    if (!token || !isUuid(token)) {
      return NextResponse.json(
        { error: "Enlace inválido o expirado" },
        { status: 404 },
      );
    }

    let body: unknown;
    try {
      body = await request.json();
    } catch {
      return NextResponse.json({ error: "JSON inválido" }, { status: 400 });
    }

    const parsed = parseVisitBody(body, { requireVetIdentity: true });
    if (!parsed.ok) {
      return NextResponse.json({ error: parsed.error }, { status: 400 });
    }

    // Se validan antes de guardar nada: un dato mal cargado no deja la visita a medias.
    const applications = parseVisitApplications(body, parsed.data.visit_date);
    if (!applications.ok) {
      return NextResponse.json({ error: applications.error }, { status: 400 });
    }

    const nextVisit = parseNextVisit(body, parsed.data.visit_date);
    if (!nextVisit.ok) {
      return NextResponse.json({ error: nextVisit.error }, { status: 400 });
    }

    try {
      const result = await insertVisitByVet(token, {
        visit_date: parsed.data.visit_date,
        summary: parsed.data.summary,
        indications: parsed.data.indications,
        tags: parsed.data.tags,
        vet_name: parsed.data.vet_name!,
        vet_license: parsed.data.vet_license!,
        attachments: parsed.data.attachments,
        weight_kg: parsed.data.weight_kg,
      });

      if (!result) {
        return NextResponse.json(
          { error: "Enlace inválido o expirado" },
          { status: 404 },
        );
      }

      const calendarFailed: string[] = [];
      for (const application of applications.data) {
        const dose = {
          applied_at: parsed.data.visit_date,
          next_due_at: application.next_due_at,
        };
        try {
          const item = application.id
            ? await applyPreventiveDoseByVet(token, application.id, dose)
            : await insertPreventiveItemByVet(token, {
                kind: application.kind,
                name: application.name,
                last_applied_at: dose.applied_at,
                next_due_at: dose.next_due_at,
              });
          if (!item) calendarFailed.push(application.name);
        } catch (error) {
          console.error("[vet-view visit application]", error);
          calendarFailed.push(application.name);
        }
      }

      // Queda en el calendario como cita pendiente, así el tutor recibe el recordatorio.
      if (nextVisit.data) {
        const { id, reason, date } = nextVisit.data;
        const pending = { name: reason, last_applied_at: null, next_due_at: date };
        try {
          const item = id
            ? await updatePreventiveItemByVet(token, id, pending)
            : await insertPreventiveItemByVet(token, { kind: "checkup", ...pending });
          if (!item) calendarFailed.push(reason);
        } catch (error) {
          console.error("[vet-view visit next]", error);
          calendarFailed.push(reason);
        }
      }

      try {
        await notifyTutorPetVisit({
          tutorId: result.tutor_id,
          petId: result.visit.pet_id,
          petName: result.pet_name,
          vetName: result.visit.vet_name,
          hasIndications: Boolean(result.visit.indications?.trim()),
        });
      } catch (error) {
        console.error("[vet-view visit notify]", error);
      }

      return NextResponse.json(
        { visit: result.visit, calendar_failed: calendarFailed },
        { status: 201 },
      );
    } catch (error) {
      const message =
        error instanceof Error ? error.message : "Error interno";
      console.error("[vet-view visit POST]", error);
      const status =
        message.includes("MB") ||
        message.includes("permitido") ||
        message.includes("Máximo") ||
        message.includes("vacío")
          ? 400
          : 500;
      return NextResponse.json(
        { error: status === 400 ? message : "Error interno" },
        { status },
      );
    }
  },
);
