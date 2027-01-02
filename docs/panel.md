# Panel de Caudillos

Entrá al juego y abrí [el panel](https://panel.caudillos.xyz) en el mismo navegador. Si se vence la sesión, el enlace de ingreso abre otra pestaña. Volvé al panel y elegí **Ya inicié sesión**. Las direcciones anteriores redirigen al nuevo sitio.

## Permisos

| Función | Propietario | Administración | Moderación |
|---|---|---|---|
| Ver conectados, caudillo y facción, buscar usuarios | Sí | Sí | Sí |
| Leer denuncias, antecedentes y contexto, ver estadísticas de charla | Sí | Sí | Sí |
| Desestimar denuncias, ocultar mensajes o nombres de grupo, silenciar por 1 o 7 días | Sí | Sí | Sí, solo jugadores |
| Silenciar permanentemente | Sí | Sí, salvo propietario y administradores | No |
| Mensajes al equipo | Leer y marcar | Leer y marcar | Leer |
| Métricas, mapa, fichas completas, rendimiento y errores | Sí | Sí | No |
| Consultar y clasificar casos de juego limpio, y mirar los pactos entre cuentas que comparten equipo o red | Sí | Sí | No |
| Medallas y cuentas de prueba | Sí | Sí, salvo propietario y administradores | No |
| Gestionar moderación | Sí | Sí | No |
| Gestionar administradores y permisos históricos de anuncios | Sí | No | No |
| Respaldo del mundo | Sí | No | No |
| Historial | Todo | Salvo cambios de administración | Decisiones propias |

En **Equipo**, indicá el usuario exacto del juego, el rol y el motivo. El rol es global y se vuelve a comprobar en cada solicitud. La cuenta del propietario se determina exclusivamente por el ID estable de Better Auth configurado en el Worker. No se puede editar desde el panel.

Las sanciones requieren una denuncia pendiente. Ocultar un mensaje o un nombre y silenciar al autor requieren motivo. No copies conversaciones ni datos privados en el motivo. El registro de D1 conserva 180 días de actividad y se limpia cada noche. Las decisiones en el Durable Object de la charla tienen dos registros con el mismo identificador de operación. Un inicio sin resultado requiere revisar la denuncia antes de repetir la acción.

## Aplicaciones y sesión

El Worker estático del panel solo sirve el resultado de `bun run build:panel`. Su política de seguridad incluye el hash del script generado. El Worker del juego se arma con `bun run build:game` y sigue siendo el único con acceso a D1, Better Auth y los mundos. El juego conserva el diagnóstico local con F2.

La cookie de sesión se envía al host del juego en llamadas con credenciales a `/api/dominios/panel/`. Solo el origen exacto del panel puede hacer esas solicitudes. La sesión del panel no registra visitas al juego. Las rutas administrativas anteriores se retiran salvo `/api/dominios/recados`, reservada a la integración `cartero`.

## Transición y publicación

Los dos flujos son manuales y comparten el turno de publicación de Caudillos en `ataschz/me`. Coordinar con las demás ramas antes de integrar. El despliegue del juego toma la última versión de main.

1. Antes de publicar, confirmar con Ata el ID de su cuenta y la lista de personas que pasarán al nuevo equipo. La tabla `staff` conserva su función estadística. La tabla `admin` conserva los anuncios de la charla. Ninguna de las dos concede acceso al panel. No hay promociones automáticas.
2. Con autorización de Ata, configurar `DOMINIOS_OWNER_ID` en `doppler-personal`, proyecto `caudillos-game`, y sincronizar el secreto homónimo con el flujo privado del juego. Comprobar que corresponde a una única cuenta vigente. No guardar su valor en el repositorio. El panel estático no requiere secretos de la aplicación.
3. Con la confirmación de DNS y producción, comprobar que el nombre del panel esté disponible y ejecutar `caudillos-panel.yml`. El Custom Domain de Cloudflare crea el registro y certificado. Verificar HTTPS, la política de seguridad y el HTML. La API nueva estará disponible al completar el paso siguiente.
4. Ejecutar `caudillos.yml` para aplicar la migración aditiva y publicar el servidor. Verificar el ingreso del propietario, otorgar los roles confirmados desde **Equipo** y probar los tres perfiles y una cuenta común. Revisar recados, anuncios, auditoría, redirecciones y el cierre de sesión.
5. Ante problemas con el cliente, volver a publicar una versión compatible del panel en su Worker. Si falla el dominio, recuperar el Custom Domain o servir temporalmente la misma aplicación con la lista de orígenes y su CSP adaptadas al alojamiento de contingencia. Mantener el control de permisos y la auditoría en el servidor. No restaurar la autorización antigua por `staff`.

## Pruebas locales

Tras `bun install --frozen-lockfile` y `bun run build`, ejecutar `bun run test`. Las pruebas de servidor usan Miniflare con usuarios ficticios. Cubren el origen de las peticiones, los permisos, la revocación en una sesión existente, las fichas reducidas, la moderación y los fallos de auditoría.
