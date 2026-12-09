# Speech · Salda (≈ 2:30–3:00)

Para el video ≤ 3 min y la UI `/speech`. Cobros en demo: **live** vía pey.

## Apertura (20 s)

«En México dividir una cuenta todavía se resuelve con capturas de WhatsApp o con una terminal que cobra comisión. **Salda** cambia eso: divide, compensa y cobra con CoDi, sin comisión de terminal y sin quedarnos con el dinero.»

## Problema (25 s)

«Amigos, roomies y proveedores se deben entre sí. El dinero da vueltas. Nadie sabe quién ya pagó. Y si cobras con TPV, pierdes margen.»

## Solución (40 s)

«Salda tiene cuatro módulos en una sola consola:

1. **Cobros** — salas compartibles que se liquidan en vivo.
2. **Dividir cuentas** — gastos grupales o deudas cruzadas al mínimo de transferencias.
3. **Canales** — QR CoDi, Push al celular o Link.
4. **Resultados** — confirmación y timeline.

Todo viaja por el API de pey hacia Banxico. El depósito es directo a la cuenta destino.»

## Demo en vivo (60–70 s)

1. Abrir la Demo Pública → `/app` → Cobros o Canales.
2. Emitir QR / Push / Link **live**.
3. Mostrar rail con estado del Mensaje de Cobro.
4. Confirmar resultado (webhook firmado o estatus live).
5. Mostrar sala `/pay/{roomId}` o Resultados.
6. Cerrar: «La sala llega a 100% cuando CoDi confirma.»

## Cierre (20 s)

«Salda no es un wallet ni un concentrador: organiza quién paga a quién y dispara CoDi solo por el saldo que importa. Código en GitHub. Gracias.»

## Notas (reglas)

- No sugerir que somos producto oficial de pey o de Banco de México / CoDi.
- El video debe verse el cobro CoDi funcionando de punta a punta.
- Tiempo total ≤ 3 minutos.
- Demo estable: https://salda.edggdev.cloud
