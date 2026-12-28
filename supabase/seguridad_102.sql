-- ═══════════════════════════════════════════════════════════════
-- Pairx · seguridad y rendimiento de la base de datos (versión 1.0.2)
-- Se ejecuta UNA vez en Supabase → SQL Editor → New query → pegar → Run.
-- Va todo dentro de una transacción: si algo falla, no se cambia nada.
-- No cambia ninguna decisión de producto: solo cierra puertas y acelera consultas.
-- ═══════════════════════════════════════════════════════════════
begin;

-- 1) Funciones internas (automatismos) que cualquiera podía llamar desde fuera.
--    Los automatismos siguen funcionando igual: PostgreSQL no comprueba este permiso al dispararlos.
revoke execute on function public.calcular_puntos() from public, anon, authenticated;
revoke execute on function public.limitar_certificado() from public, anon, authenticated;
revoke execute on function public.preparar_resultado() from public, anon, authenticated;
revoke execute on function public.proteger_suspension() from public, anon, authenticated;
revoke execute on function public.proteger_verificacion() from public, anon, authenticated;
revoke execute on function public.proxima_a_historial() from public, anon, authenticated;
revoke execute on function public.solo_cambiar_estado() from public, anon, authenticated;
revoke execute on function public.solo_visibilidad_resultado() from public, anon, authenticated;
revoke execute on function public.tras_bloqueo() from public, anon, authenticated;
revoke execute on function public.tras_bloqueo_seguir() from public, anon, authenticated;
revoke execute on function public.tras_cambio_resultado() from public, anon, authenticated;
revoke execute on function public.validar_pareja() from public, anon, authenticated;
revoke execute on function public.resumir_resultados(uuid) from public, anon, authenticated;
revoke execute on function public.tiempo_a_segundos(text) from anon;
-- Las que usa la app (reglas de acceso y llamadas) solo para usuarios con sesión, nunca sin sesión
revoke execute on function public.es_admin() from public, anon;
revoke execute on function public.hay_bloqueo(uuid, uuid) from public, anon;
revoke execute on function public.son_amigos(uuid, uuid) from public, anon;
revoke execute on function public.ocultos_para_mi() from public, anon;
revoke execute on function public.sumar_visualizacion(bigint) from public, anon;
revoke execute on function public.borrar_mi_cuenta() from public, anon;
grant execute on function public.es_admin(), public.hay_bloqueo(uuid, uuid), public.son_amigos(uuid, uuid),
  public.ocultos_para_mi(), public.sumar_visualizacion(bigint), public.borrar_mi_cuenta() to authenticated;

-- 2) Ruta de búsqueda fija en las 4 funciones que no la tenían (evita que se "cuele" otra función con el mismo nombre)
alter function public.proteger_verificacion() set search_path = public, pg_temp;
alter function public.solo_cambiar_estado() set search_path = public, pg_temp;
alter function public.solo_visibilidad_resultado() set search_path = public, pg_temp;
alter function public.tiempo_a_segundos(text) set search_path = public, pg_temp;

-- 3) Visualizaciones: nadie suma vistas a sus propios vídeos
create or replace function public.sumar_visualizacion(video_id bigint)
returns integer language sql security definer set search_path = public as $$
  update public.videos set visualizaciones = visualizaciones + 1
  where id = video_id and user_id <> auth.uid()
  returning visualizaciones;
$$;

-- 4) Vídeos, plazas y seguidores respetan los bloqueos y las cuentas suspendidas
--    (como ya hacían perfiles, carreras y entrenos). "exists (… profiles …)" oculta a los suspendidos.
alter policy "videos visibles para usuarios" on public.videos using (
  user_id = (select auth.uid())
  or (not public.hay_bloqueo((select auth.uid()), user_id) and exists (select 1 from public.profiles p where p.id = videos.user_id))
);
alter policy "ver plazas" on public.plazas using (
  user_id = (select auth.uid())
  or (not public.hay_bloqueo((select auth.uid()), user_id) and exists (select 1 from public.profiles p where p.id = plazas.user_id))
);
alter policy "ver seguimientos" on public.seguimientos using (
  seguidor = (select auth.uid()) or seguido = (select auth.uid())
  or (not public.hay_bloqueo((select auth.uid()), seguidor) and not public.hay_bloqueo((select auth.uid()), seguido))
);

-- 5) Tablas antiguas sin uso (comprobado el 28-dic-2026: 0 filas en las tres)
drop table if exists public.entrenamientos;
drop table if exists public.parejas;
drop table if exists public.profiles_antigua;

-- 6) Rendimiento: índices que faltaban para las relaciones entre tablas
create index if not exists profiles_pareja_id_idx on public.profiles (pareja_id);
create index if not exists videos_user_id_idx on public.videos (user_id);
create index if not exists solicitudes_para_idx on public.solicitudes (para);
create index if not exists mensajes_de_idx on public.mensajes (de);
create index if not exists mensajes_para_idx on public.mensajes (para);
create index if not exists plazas_user_id_idx on public.plazas (user_id);
create index if not exists bloqueos_bloqueado_idx on public.bloqueos (bloqueado);
create index if not exists denuncias_denunciante_idx on public.denuncias (denunciante);
create index if not exists denuncias_denunciado_idx on public.denuncias (denunciado);

-- 7) Rendimiento: las reglas de acceso calculan "quién soy" una vez por consulta, no una vez por fila
alter policy "crear mi perfil" on public.profiles with check ((id = (select auth.uid())));
alter policy "editar mi perfil" on public.profiles using ((id = (select auth.uid()))) with check ((id = (select auth.uid())));
alter policy "subir mis videos" on public.videos with check ((user_id = (select auth.uid())));
alter policy "borrar mis videos" on public.videos using ((user_id = (select auth.uid())));
alter policy "dejar de seguir" on public.seguimientos using ((seguidor = (select auth.uid())));
alter policy "ver entrenos" on public.entrenos using (((user_id = (select auth.uid())) OR ((NOT hay_bloqueo((select auth.uid()), user_id)) AND ((visibilidad = 'publico'::text) OR ((visibilidad = 'amigos'::text) AND son_amigos((select auth.uid()), user_id))))));
alter policy "ver mis solicitudes" on public.solicitudes using (((de = (select auth.uid())) OR (para = (select auth.uid()))));
alter policy "responder solicitud" on public.solicitudes using ((para = (select auth.uid()))) with check ((para = (select auth.uid())));
alter policy "retirar solicitud" on public.solicitudes using ((de = (select auth.uid())));
alter policy "ver mis mensajes" on public.mensajes using (((de = (select auth.uid())) OR (para = (select auth.uid()))));
alter policy "publicar mi plaza" on public.plazas with check (((user_id = (select auth.uid())) AND (fecha >= CURRENT_DATE)));
alter policy "retirar mi plaza" on public.plazas using ((user_id = (select auth.uid())));
alter policy "añadir mi resultado" on public.resultados with check ((user_id = (select auth.uid())));
alter policy "borrar mi resultado" on public.resultados using ((user_id = (select auth.uid())));
alter policy "mis datos privados" on public.datos_privados using ((id = (select auth.uid()))) with check ((id = (select auth.uid())));
alter policy "mis bloqueos" on public.bloqueos using ((bloqueador = (select auth.uid()))) with check ((bloqueador = (select auth.uid())));
alter policy "enviar solicitud" on public.solicitudes with check (((de = (select auth.uid())) AND (estado = 'pendiente'::text) AND (NOT hay_bloqueo(de, para))));
alter policy "escribir mensaje" on public.mensajes with check (((de = (select auth.uid())) AND (NOT hay_bloqueo(de, para)) AND (EXISTS ( SELECT 1
   FROM solicitudes s
  WHERE ((s.estado = 'aceptada'::text) AND (((s.de = (select auth.uid())) AND (s.para = mensajes.para)) OR ((s.para = (select auth.uid())) AND (s.de = mensajes.para))))))));
alter policy "denunciar" on public.denuncias with check (((denunciante = (select auth.uid())) AND (denunciado <> (select auth.uid())) AND (estado = 'abierta'::text)));
alter policy "ver mis denuncias" on public.denuncias using ((denunciante = (select auth.uid())));
alter policy "seguir" on public.seguimientos with check (((seguidor = (select auth.uid())) AND (NOT hay_bloqueo(seguidor, seguido))));
alter policy "añadir mi entreno" on public.entrenos with check ((user_id = (select auth.uid())));
alter policy "editar mi entreno" on public.entrenos using ((user_id = (select auth.uid()))) with check ((user_id = (select auth.uid())));
alter policy "borrar mi entreno" on public.entrenos using ((user_id = (select auth.uid())));
alter policy "ver resultados" on public.resultados using (((user_id = (select auth.uid())) OR ((estado = 'verificado'::text) AND (visibilidad = 'publico'::text) AND (NOT hay_bloqueo((select auth.uid()), user_id)))));
alter policy "cambiar visibilidad de mi resultado" on public.resultados using ((user_id = (select auth.uid()))) with check ((user_id = (select auth.uid())));
alter policy "ver proximas" on public.proximas_carreras using (((user_id = (select auth.uid())) OR (NOT hay_bloqueo((select auth.uid()), user_id))));
alter policy "añadir mi proxima" on public.proximas_carreras with check ((user_id = (select auth.uid())));
alter policy "editar mi proxima" on public.proximas_carreras using ((user_id = (select auth.uid()))) with check ((user_id = (select auth.uid())));
alter policy "borrar mi proxima" on public.proximas_carreras using ((user_id = (select auth.uid())));
alter policy "saber si soy admin" on public.admins using ((user_id = (select auth.uid())));
alter policy "perfiles visibles para usuarios" on public.profiles using (((NOT suspendido) OR (id = (select auth.uid())) OR es_admin()));

commit;
