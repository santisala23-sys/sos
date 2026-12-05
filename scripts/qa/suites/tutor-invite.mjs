import { activationCodes, PERSON_DATA, PET_DATA, registerPush } from "../fixtures.mjs";

const PHONE = "+5491155550001";

function tokenOf(url) {
  return /compartir\/([^/?#]+)/.exec(url ?? "")?.[1];
}

export default async function tutorInvite(ctx) {
  const owner = await ctx.createVerifiedUser({ email: "duena-invita@qa.test", fullName: "Dueña QA" });
  await ctx.sql("UPDATE users SET max_profiles = 20 WHERE email = $1", [owner.email]);
  const guest = await ctx.createVerifiedUser({ email: "invitada@qa.test", fullName: "Invitada QA" });
  const third = await ctx.createVerifiedUser({ email: "tercero@qa.test", fullName: "Tercero QA" });
  const codes = await activationCodes(ctx, "person", 6);

  const activate = (code, extra) =>
    owner.client.rotateIp().post(`/api/activar/${code}`, {
      ...PERSON_DATA,
      secondary_contact_name: null,
      secondary_contact_phone: null,
      ...extra,
    });
  const pendingOf = async (profileId) =>
    (await owner.client.get(`/api/profile-share-invites/pending?profileId=${profileId}`)).json.invites;

  await ctx.check("Activar guarda obra social y alergias en lista", async () => {
    const res = await activate(codes[0].code, { allergies: "Penicilina\nManí", health_insurance: "OSDE 310" });
    ctx.expectStatus(res, 200);
    ctx.expect(res.json.profile.health_insurance === "OSDE 310", `obra social=${res.json.profile.health_insurance}`);
    ctx.expect(res.json.profile.allergies === "Penicilina\nManí", JSON.stringify(res.json.profile.allergies));
    ctx.expect(res.json.invite === null, "no debería haber invitación");
  }, { severity: "high" });

  await ctx.check("Tutor 2 sin WhatsApp ni mail, o con datos inválidos, se rechaza", async () => {
    ctx.expectStatus(await activate(codes[1].code, { tutor_invite: { name: "Laura" } }), 400, "sin contacto");
    ctx.expectStatus(await activate(codes[1].code, { tutor_invite: { name: "Laura", email: "no-es-mail" } }), 400, "mail inválido");
    ctx.expectStatus(await activate(codes[1].code, { tutor_invite: { phone: PHONE } }), 400, "sin nombre");
  }, { severity: "medium" });

  let phoneProfile = null;
  await ctx.check("Con WhatsApp: contacto público al instante, link wa.me e invitación pendiente", async () => {
    const res = await activate(codes[1].code, { tutor_invite: { name: "Laura", phone: PHONE } });
    ctx.expectStatus(res, 200);
    phoneProfile = res.json.profile;
    ctx.expect(phoneProfile.secondary_contact_phone === PHONE, "no quedó como contacto");
    ctx.expect(res.json.invite.whatsappUrl?.startsWith("https://wa.me/5491155550001?"), res.json.invite.whatsappUrl);
    const pending = await pendingOf(phoneProfile.id);
    ctx.expect(pending.length === 1 && !pending[0].expired, JSON.stringify(pending));
  }, { severity: "critical" });

  await ctx.check("Reenviar anula el link anterior y genera uno nuevo", async () => {
    const [before] = await pendingOf(phoneProfile.id);
    const res = await owner.client.post(`/api/qr-profiles/${phoneProfile.id}/shares/invites/${before.id}`, {});
    ctx.expectStatus(res, 200);
    ctx.expect(res.json.invite.inviteUrl !== before.inviteUrl, "mismo link");
    ctx.expectStatus(await guest.client.post(`/api/profile-share-invites/${tokenOf(before.inviteUrl)}/accept`, {}), 410, "link viejo");
    ctx.expect((await pendingOf(phoneProfile.id)).length === 1, "quedaron duplicadas");
  }, { severity: "high" });

  await ctx.check("Otra cuenta no puede reenviar ni cancelar", async () => {
    const [invite] = await pendingOf(phoneProfile.id);
    const url = `/api/qr-profiles/${phoneProfile.id}/shares/invites/${invite.id}`;
    ctx.expectStatus(await third.client.post(url, {}), 404, "reenviar");
    ctx.expectStatus(await third.client.del(url), 404, "cancelar");
  }, { severity: "critical" });

  await ctx.check("Dos cuentas aceptando a la vez: solo una queda como tutora", async () => {
    const [invite] = await pendingOf(phoneProfile.id);
    const url = `/api/profile-share-invites/${tokenOf(invite.inviteUrl)}/accept`;
    const results = await Promise.all([guest.client.post(url, {}), third.client.post(url, {})]);
    const statuses = results.map((r) => r.status).sort();
    ctx.expect(statuses.join() === "200,410", `estados ${statuses}`);
    const rows = await ctx.sql("SELECT * FROM profile_shares WHERE profile_id = $1", [phoneProfile.id]);
    ctx.expect(rows.length === 1, `${rows.length} accesos`);
    const share = rows[0];
    ctx.expect(share.can_receive_alerts && share.can_view_profile && !share.can_edit_profile, JSON.stringify(share));
    ctx.expect((await pendingOf(phoneProfile.id)).length === 0, "sigue pendiente");
  }, { severity: "critical" });

  await ctx.check("Perfil propio: guarda para quién es e invita al contacto 1", async () => {
    const [extra] = await activationCodes(ctx, "person", 1);
    const res = await activate(extra.code, {
      holder_relation: "self",
      invite_primary_contact: true,
      emergency_contact_phone: PHONE,
    });
    ctx.expectStatus(res, 200);
    ctx.expect(res.json.profile.holder_relation === "self", `relación=${res.json.profile.holder_relation}`);
    ctx.expect(res.json.contactInvite?.whatsappUrl, JSON.stringify(res.json.contactInvite));
    ctx.expect(!res.json.profile.secondary_contact_phone, "el contacto 1 no debe duplicarse como contacto 2");
    ctx.expect((await pendingOf(res.json.profile.id)).length === 1, "falta la invitación");
  }, { severity: "high" });

  await ctx.check("Perfil de otra persona: no invita al contacto 1", async () => {
    const [extra] = await activationCodes(ctx, "person", 1);
    const res = await activate(extra.code, { holder_relation: "other", invite_primary_contact: true });
    ctx.expectStatus(res, 200);
    ctx.expect(res.json.profile.holder_relation === "other", `relación=${res.json.profile.holder_relation}`);
    ctx.expect(res.json.contactInvite === null, "no debería invitar");
  }, { severity: "medium" });

  let mailProfile = null;
  await ctx.check("Solo con mail: llega la invitación y todavía no aparece como contacto", async () => {
    const res = await activate(codes[2].code, { tutor_invite: { name: "Carlos", email: "carlos@qa.test" } });
    ctx.expectStatus(res, 200);
    mailProfile = res.json.profile;
    ctx.expect(!mailProfile.secondary_contact_name && !mailProfile.secondary_contact_phone, "no debería figurar");
    ctx.expect(res.json.invite.emailStatus === "sent", res.json.invite.emailStatus);
    const mail = await ctx.waitMail((m) => m.to.includes("carlos@qa.test"), { label: "mail de invitación" });
    ctx.expect(/tutor/i.test(mail.subject), mail.subject);
  }, { severity: "critical" });

  await ctx.check("Reenviar el mail enseguida respeta la espera", async () => {
    const [invite] = await pendingOf(mailProfile.id);
    ctx.expectStatus(await owner.client.post(`/api/qr-profiles/${mailProfile.id}/shares/invites/${invite.id}`, {}), 429);
  }, { severity: "medium" });

  await ctx.check("Al aceptar dejando el teléfono aparece como contacto y recibe el SOS", async () => {
    const [invite] = await pendingOf(mailProfile.id);
    const token = tokenOf(invite.inviteUrl);
    const preview = await ctx.client().get(`/api/profile-share-invites/${token}`);
    ctx.expect(preview.json.needsPhone === true, "no pide teléfono");
    ctx.expectStatus(await guest.client.post(`/api/profile-share-invites/${token}/accept`, { phone: "12" }), 400, "teléfono inválido");
    ctx.expectStatus(await guest.client.post(`/api/profile-share-invites/${token}/accept`, { phone: "+5491155550002" }), 200);
    const [row] = await ctx.sql("SELECT secondary_contact_name AS n, secondary_contact_phone AS p FROM qr_profiles WHERE id = $1", [mailProfile.id]);
    ctx.expect(row.n === "Carlos" && row.p === "+5491155550002", JSON.stringify(row));
    const push = await registerPush(ctx, guest);
    const before = await ctx.pushCount(push.sub);
    ctx.expectStatus(await ctx.client().post("/api/alerts/sos", { slug: mailProfile.slug }), 200);
    await ctx.waitPush(push.sub, (x) => x.title.includes("SOS"), { after: before });
  }, { severity: "critical" });

  await ctx.check("Cancelar puede sacar o dejar el contacto; un link vencido no sirve", async () => {
    const res = await activate(codes[3].code, { tutor_invite: { name: "Sofi", phone: PHONE } });
    const profile = res.json.profile;
    const contact = async () =>
      (await ctx.sql("SELECT secondary_contact_phone AS p FROM qr_profiles WHERE id = $1", [profile.id]))[0].p;

    let [invite] = await pendingOf(profile.id);
    await ctx.sql("UPDATE profile_share_invites SET invite_expires_at = NOW() - interval '1 minute' WHERE id = $1", [invite.id]);
    ctx.expectStatus(await third.client.post(`/api/profile-share-invites/${tokenOf(invite.inviteUrl)}/accept`, {}), 410, "vencido");
    ctx.expect((await pendingOf(profile.id))[0].expired === true, "no figura vencida");

    const resent = await owner.client.post(`/api/qr-profiles/${profile.id}/shares/invites/${invite.id}`, {});
    ctx.expectStatus(resent, 200, "reenviar vencida");
    ctx.expectStatus(await owner.client.del(`/api/qr-profiles/${profile.id}/shares/invites/${resent.json.invite.id}`), 200);
    ctx.expect((await contact()) === PHONE, "se borró el contacto sin pedirlo");

    await ctx.sql("UPDATE profile_share_invites SET revoked_at = NULL WHERE id = $1", [resent.json.invite.id]);
    ctx.expectStatus(await owner.client.del(`/api/qr-profiles/${profile.id}/shares/invites/${resent.json.invite.id}?removeContact=1`), 200);
    ctx.expect(!(await contact()), "no se quitó el contacto");
  }, { severity: "high" });

  await ctx.check("Mascota: el tutor 2 además ve la libreta", async () => {
    const [pet] = await activationCodes(ctx, "pet", 1);
    const res = await owner.client.rotateIp().post(`/api/activar/${pet.code}`, { ...PET_DATA, tutor_invite: { name: "Laura", phone: PHONE } });
    ctx.expectStatus(res, 200);
    ctx.expectStatus(await guest.client.post(`/api/profile-share-invites/${tokenOf(res.json.invite.inviteUrl)}/accept`, {}), 200);
    const [share] = await ctx.sql("SELECT can_view_health_book AS book, can_edit_profile AS edit FROM profile_shares WHERE profile_id = $1", [res.json.profile.id]);
    ctx.expect(share.book === true && share.edit === false, JSON.stringify(share));
  }, { severity: "high" });

  const waiting = async (client) => (await client.get("/api/profile-share-invites/mine")).json.invites;

  await ctx.check("Abrir el link y registrarse sin aceptar: la invitación aparece en el panel", async () => {
    const res = await activate(codes[4].code, { tutor_invite: { name: "Nico", phone: PHONE } });
    ctx.expectStatus(res, 200);
    const token = tokenOf(res.json.invite.inviteUrl);

    const visitor = ctx.client();
    ctx.expectStatus(await visitor.get(`/api/profile-share-invites/${token}`), 200);
    const remembered = visitor.jar.get("sos_invites");
    ctx.expect(remembered?.includes(token), "no se guardó la invitación en el navegador");

    const newcomer = await ctx.createVerifiedUser({ email: "nico@qa.test", fullName: "Nico QA" });
    ctx.expect((await waiting(newcomer.client)).length === 0, "la ve sin haber abierto el link");
    newcomer.client.setCookie("sos_invites", remembered);
    const list = await waiting(newcomer.client);
    ctx.expect(list.length === 1 && list[0].token === token, JSON.stringify(list));

    owner.client.setCookie("sos_invites", remembered);
    ctx.expect(!(await waiting(owner.client)).some((i) => i.token === token), "la dueña ve su propia invitación");
    owner.client.jar.delete("sos_invites");

    ctx.expectStatus(await newcomer.client.post(`/api/profile-share-invites/${token}/accept`, {}), 200);
    ctx.expect((await waiting(newcomer.client)).length === 0, "sigue apareciendo después de aceptar");
    ctx.expectStatus(await ctx.client().get("/api/profile-share-invites/mine"), 401, "sin sesión");
  }, { severity: "critical" });

  await ctx.check("Invitación por mail: aparece al entrar con ese correo ya verificado", async () => {
    const res = await activate(codes[5].code, { tutor_invite: { name: "Vero", email: "vero@qa.test" } });
    ctx.expectStatus(res, 200);
    const unverified = ctx.client();
    ctx.expectStatus(await unverified.post("/api/auth/register", {
      email: "vero@qa.test", password: "QaPass123", fullName: "Vero", acceptedTerms: true, declaredEligible: true,
    }), [200, 201]);
    ctx.expect((await waiting(unverified)).length === 0, "la ve sin verificar el email");
    const mail = await ctx.waitMail((m) => m.to.includes("vero@qa.test") && /verificaci/i.test(m.subject));
    const code = /\b(\d{6})\b/.exec(mail.text || mail.html)?.[1];
    ctx.expectStatus(await unverified.post("/api/auth/verify-email", { code }), 200);
    const list = await waiting(unverified);
    ctx.expect(list.length === 1 && list[0].profileName === PERSON_DATA.beneficiary_name, JSON.stringify(list));
    ctx.expect((await waiting(third.client)).length === 0, "la ve otra cuenta");
    const [invite] = await pendingOf(res.json.profile.id);
    ctx.expectStatus(await owner.client.del(`/api/qr-profiles/${res.json.profile.id}/shares/invites/${invite.id}`), 200);
    ctx.expect((await waiting(unverified)).length === 0, "sigue apareciendo cancelada");
  }, { severity: "critical" });

  await ctx.check("El destino se conserva al verificar y no permite salir del sitio", async () => {
    const ok = await guest.client.get("/verificar?redirect=%2Fcompartir%2Fabc");
    ctx.expect(ok.location?.endsWith("/compartir/abc"), `location=${ok.location}`);
    for (const evil of ["%2F%2Fevil.com", "%2F%5Cevil.com", "https%3A%2F%2Fevil.com"]) {
      const res = await guest.client.get(`/login?redirect=${evil}`);
      ctx.expect(!res.location?.includes("evil.com"), `${evil} → ${res.location}`);
    }
    const fresh = ctx.client();
    ctx.expectStatus(await fresh.post("/api/auth/register", {
      email: "invitado-nuevo@qa.test", password: "QaPass123", fullName: "Nuevo", acceptedTerms: true, declaredEligible: true,
    }), [200, 201]);
    const gate = await fresh.get("/register?redirect=%2Fcompartir%2Fabc");
    ctx.expect(gate.location?.includes("/verificar?redirect=%2Fcompartir%2Fabc"), `location=${gate.location}`);
  }, { severity: "high" });
}
