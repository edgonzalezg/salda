# Speech · Salda (≈ 2:30–3:00)

Versión para presentar con la UI en `/speech` y la consola en `/app`.

## Apertura (20 s)

«En México dividir una cuenta todavía se resuelve con capturas de WhatsApp o con una terminal que cobra 3.5%. **Salda** cambia eso: divide, compensa y cobra con CoDi, sin comisión y sin quedarnos con el dinero.»

## Problema (25 s)

«Amigos, roomies y proveedores se deben entre sí. El dinero da vueltas. Nadie sabe quién ya pagó. Y si cobras con TPV, pierdes margen.»

## Solución (40 s)

«Salda tiene cuatro módulos en una sola consola:

1. **Cobros** — salas compartibles que se liquidan en vivo.
2. **Dividir cuentas** — gastos grupales o deudas cruzadas al mínimo de transferencias.
3. **Canales** — QR CoDi, Push al celular o Link.
4. **Resultados** — confirmación bancaria y timeline.

Todo viaja por el API de pey hacia Banxico. El depósito es directo a la cuenta destino.»

## Demo en vivo (60–70 s)

1. Abrir `/app` → Cobros → escenario cena → emitir QR.
2. Mostrar rail con QR y estado.
3. Dividir cuentas → optimizar → abrir sala.
4. Confirmar cobro (webhook o simulación operable si el portal aún no tiene CoDi habilitado).
5. Cerrar: «La sala llega a 100% cuando CoDi confirma.»

## Cierre (20 s)

«Salda no es un wallet ni un concentrador: es la capa que organiza quién paga a quién y dispara CoDi solo por el saldo que importa. Open source en GitHub. Gracias.»

## Notas

- No decir «somos pey» ni «somos CoDi».
- Declarar si el cobro es live o simulación.
- Tiempo total ≤ 3 minutos (requisito de video).
