import { NextResponse } from "next/server";
import { withApi } from "@/lib/api/with-api";
import {
  buildBatchExportZipBuffer,
  detectExportTemplate,
  generateBatchExportFiles,
  isExportTemplateKey,
} from "@/lib/activation/batch-export";
import { buildBatchPrintPdf } from "@/lib/activation/batch-print-pdf";
import { getActivationUrl } from "@/lib/activation/codes";
import {
  getProductBatchById,
  listActivationsByBatch,
  updateProductBatchProfileType,
  updateProductBatchVeterinary,
} from "@/lib/db/queries-activation";
import { isUuid } from "@/lib/utils/uuid";
import { isProfileType } from "@/lib/profile-types";
import {
  getDefaultPrintTemplate,
  getPrintTemplateById,
} from "@/lib/db/queries-print-templates";
import { getAppUrl } from "@/lib/utils/app-url";
import { getPublicProfileUrl } from "@/lib/utils/slug";

export const maxDuration = 60;

export const GET = withApi(
  { requireAdmin: true, rateLimit: "admin" },
  async (request, context) => {
    const params = await context.params;
    const batchId = params?.id;
    if (!batchId) {
      return NextResponse.json({ error: "ID requerido" }, { status: 400 });
    }

    const batch = await getProductBatchById(batchId);
    if (!batch) {
      return NextResponse.json({ error: "Lote no encontrado" }, { status: 404 });
    }

    const activations = await listActivationsByBatch(batchId);
    const { searchParams } = new URL(request.url);
    const format = searchParams.get("format");

    if (format === "csv") {
      const header =
                    "activation_code,activation_url,public_slug,profile_url,status,claimed_at,profile_type\n";
      const rows = activations
        .map((a) => {
          const slug = a.public_slug ?? "";
          const fields = [
            a.activation_code,
            getActivationUrl(a.activation_code),
            slug,
            slug ? getPublicProfileUrl(slug) : "",
            a.status,
            a.claimed_at ?? "",
            a.profile_type,
          ];
          return fields
            .map((value) => `"${String(value).replace(/"/g, '""')}"`)
            .join(",");
        })
        .join("\n");

      return new NextResponse(header + rows, {
        headers: {
          "Content-Type": "text/csv; charset=utf-8",
          "Content-Disposition": `attachment; filename="lote-${batchId.slice(0, 8)}.csv"`,
        },
      });
    }

    if (format === "pdf") {
      const onlyUnclaimed = searchParams.get("only_unclaimed") === "1";
      const templateIdParam = searchParams.get("template_id");
      const templateId = templateIdParam ?? batch.template_id ?? undefined;

      let template = templateId ? await getPrintTemplateById(templateId) : null;
      if (!template) {
        template = await getDefaultPrintTemplate();
      }
      if (!template) {
        return NextResponse.json(
          { error: "No hay plantilla de imprenta configurada." },
          { status: 400 },
        );
      }

      const activationsToExport = onlyUnclaimed
        ? activations.filter((activation) => activation.status === "unclaimed")
        : activations;

      if (activationsToExport.length === 0) {
        return NextResponse.json(
          { error: "No hay códigos para exportar en PDF." },
          { status: 400 },
        );
      }

      try {
        const pdfBuffer = await buildBatchPrintPdf({
          template,
          items: activationsToExport.map((activation) => ({
            activationUrl: getActivationUrl(activation.activation_code),
            label: activation.activation_code,
          })),
        });
        const slug = template.slug;

        return new NextResponse(new Uint8Array(pdfBuffer), {
          headers: {
            "Content-Type": "application/pdf",
            "Content-Disposition": `attachment; filename="sosme-lote-${batchId.slice(0, 8)}-${slug}-imprenta.pdf"`,
          },
        });
      } catch (error) {
        const message =
          error instanceof Error
            ? error.message
            : "Error al generar PDF de imprenta";
        return NextResponse.json({ error: message }, { status: 400 });
      }
    }

    if (format === "zip") {
      const templateParam = searchParams.get("template");
      const template =
        templateParam && isExportTemplateKey(templateParam)
          ? templateParam
          : detectExportTemplate(batch.product_label);
      const onlyUnclaimed = searchParams.get("only_unclaimed") === "1";

      try {
        const exportResult = await generateBatchExportFiles({
          batch,
          activations,
          appUrl: getAppUrl(),
          template,
          onlyUnclaimed,
        });
        const zipBuffer = await buildBatchExportZipBuffer(exportResult);
        const slug = batch.product_label
          ? batch.product_label.toLowerCase().replace(/[^a-z0-9]+/g, "-")
          : template;

        return new NextResponse(new Uint8Array(zipBuffer), {
          headers: {
            "Content-Type": "application/zip",
            "Content-Disposition": `attachment; filename="sosme-lote-${batchId.slice(0, 8)}-${slug}.zip"`,
          },
        });
      } catch (error) {
        const message =
          error instanceof Error ? error.message : "Error al exportar lote";
        return NextResponse.json({ error: message }, { status: 400 });
      }
    }

    return NextResponse.json({ activations, batch });
  },
);

export const PATCH = withApi(
  { requireAdmin: true, rateLimit: "admin" },
  async (request, context) => {
    const params = await context.params;
    const batchId = params?.id;
    if (!batchId) {
      return NextResponse.json({ error: "ID requerido" }, { status: 400 });
    }

    let body: { profile_type?: string; veterinary_id?: string | null };
    try {
      body = await request.json();
    } catch {
      return NextResponse.json({ error: "JSON inválido" }, { status: 400 });
    }

    if (body.profile_type === undefined && body.veterinary_id === undefined) {
      return NextResponse.json({ error: "Nada para cambiar" }, { status: 400 });
    }

    if (body.profile_type !== undefined) {
      const profileType = body.profile_type?.trim();
      if (!profileType || !isProfileType(profileType)) {
        return NextResponse.json(
          { error: "Categoría inválida. Usá person, pet u object." },
          { status: 400 },
        );
      }
      if (!(await updateProductBatchProfileType(batchId, profileType))) {
        return NextResponse.json({ error: "Lote no encontrado" }, { status: 404 });
      }
    }

    if (body.veterinary_id !== undefined) {
      const vetId = body.veterinary_id;
      if (vetId !== null && (typeof vetId !== "string" || !isUuid(vetId))) {
        return NextResponse.json({ error: "Veterinaria inválida" }, { status: 400 });
      }
      try {
        if (!(await updateProductBatchVeterinary(batchId, vetId))) {
          return NextResponse.json({ error: "Lote no encontrado" }, { status: 404 });
        }
      } catch {
        return NextResponse.json({ error: "No se pudo asignar la veterinaria" }, { status: 400 });
      }
    }

    const batch = await getProductBatchById(batchId);
    return NextResponse.json({ batch });
  },
);
