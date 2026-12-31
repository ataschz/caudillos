# Una obra en espera

En cada pueblo avanzan dos obras a la vez. Cuando las dos cuadrillas están ocupadas se puede dejar una más esperando: empieza sola apenas se libera una, haya o no alguien mirando. Los números están en [reglas/obras.blood](../reglas/obras.blood) (reglas 470 y 471) y **son una decisión del juego**, no un dato histórico.

## Cómo funciona

- **Se paga al empezar.** Hasta ahí no se toca ningún recurso, y el panel y el resumen muestran cuánto va a gastar. Quitarla es gratis. Una obra empezada se puede cancelar, y vuelve la mitad: está más abajo.
- **Con una cuadrilla libre, todo sigue como antes**: se paga y empieza en el momento. La excepción es el segundo nivel de un edificio en obra, que siempre espera al primero.
- **Si le falta algo**, sigue esperando, se avisa una sola vez y empieza cuando se junta. Mientras tanto no ocupa la cuadrilla: se puede encargar otra cosa.
- **Se controla dos veces**: al dejarla y al empezar. Si la veta se agotó o el lugar ya no sirve, no empieza, no cobra y queda dicho por qué hasta que alguien la quite o deje otra.
- Si el pueblo cambia de manos, lo que esperaba se borra.
- **Se enseña una vez.** Con las dos cuadrillas ocupadas, el cartel «Para seguir» propone dejar otra en espera, hasta que alguien lo hace. Queda recordado en cada aparato.
- **Si arrancó recién**, y por eso una orden no entra o ya no alcanza para pagarla, el mensaje lo dice.

## Cancelar una obra empezada

Se puede en cualquier momento, desde el panel de la obra o el resumen del pueblo. Antes de hacerlo pregunta, y dice cuánto vuelve.

- **Vuelve la mitad de lo que costó** (regla 472), falte mucho o poco. Es lo mismo que devuelve la casa de comercio cuando la ciudad la cierra. El edificio queda en el nivel que tenía.
- **Entra hasta donde da el galpón.** Lo que no entra se pierde. Lo que ya estaba de más no se toca.
- **La obra en espera** empieza ahí mismo, si alcanza para pagarla. Si era el nivel siguiente del mismo edificio, se quita: no se había pagado.
- **Un negocio que no llegó a abrir** deja libre el lugar, y su rubro también.
- Si se cancela una ampliación del galpón y lo que esperaba ya no va a entrar, queda dicho por qué no empieza.
- No es demoler: un nivel terminado no se puede deshacer.

**Por qué no vuelve todo.** Una obra sería una caja fuerte gratis: se guarda ahí lo que hay antes de un ataque y se saca después. Por eso tampoco hay un minuto de gracia, porque la hora en que llega un ataque se sabe al segundo. Devolver según lo que falta tiene el mismo problema: en una obra de tres días, a la hora volvería casi todo.

**Por qué el tope del galpón.** Sin tope, una obra serviría de segundo galpón mientras el primero se vuelve a llenar.

**Lo que se devuelve se calcula con los costos de hoy**, no con lo que se pagó: la obra no lo guarda. Si algún día un costo sube a más del doble, hay que resolver antes las obras en marcha.

La orden va con el número de la obra, no con el lugar. Así, repetida, no cancela la que empezó después.

## Por qué una y no dos

Con el método de [costos.md](costos.md) se midió cuántas obras hace quien entra cada hora y quien entra cada 6 o 12. El límite acordado era no dejar esa distancia en menos de la mitad de la de antes, para que el pueblo siga pidiendo atención.

| Pueblo  | Contra quien entra cada | Día | Con una | Con dos |
| ------- | ----------------------- | --- | ------- | ------- |
| Primero | 6 h                     | 7   | 90 %    | 75 %    |
| Primero | 6 h                     | 14  | 71 %    | 43 %    |
| Segundo | 6 h                     | 7   | 53 %    | 39 %    |
| Segundo | 12 h                    | 7   | 74 %    | 48 %    |

A quien entra poco lo frena el lugar para encargar; a quien entra seguido, los recursos. Por eso dos en espera casi no le sirven al segundo y le duplican las obras al primero.

En 7 días, quien entra cada 6 horas pasa de 56 a 84 obras en el primer pueblo, y quien entra cada hora, de 234 a 244. A los 14 días, lo invertido por quien entra cada 6 horas se multiplica por 2,7.

**Lo que no se midió:** ataques y saqueos, tratos con otros, eventos ni gente real. El modelo encarga siempre lo mejor que puede.
