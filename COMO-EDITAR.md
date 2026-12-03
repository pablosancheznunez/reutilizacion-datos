# Cómo editar y ampliar el libro

Esta guía explica cómo cambiar el libro sin tocar la parte técnica. Todo se escribe en
ficheros `.qmd`: texto normal en Markdown con unas pocas marcas para las actividades.

## 1. Editar desde el navegador (lo más rápido)

1. En cualquier página del libro, pulsa **Editar esta página** (columna de la derecha, abajo).
2. GitHub abre el capítulo. Pulsa el lápiz, haz los cambios y, abajo, **Commit changes**.
3. En unos 30 minutos la web se actualiza sola (lo hace la tarea «Publicar libros» del
   repositorio de la web). Si tienes prisa: repositorio de la web → *Actions* →
   *Publicar libros* → *Run workflow*.
4. En la pestaña *Actions* de este repositorio, la comprobación automática dice si algo se ha
   roto (actividades, accesibilidad, preguntas). Si sale en rojo, abre el registro: indica el
   capítulo y la línea.

Para cambios grandes, trabaja en tu ordenador con RStudio o Positron (abre la carpeta del
repositorio) y previsualiza con `quarto preview`.

## 2. Dónde está cada cosa

| Quiero cambiar… | Fichero |
|---|---|
| El texto de un tema | `NN-nombre.qmd` (por ejemplo `04-metricas.qmd`) |
| El orden de los temas o añadir uno | `_quarto.yml`, apartado `chapters:` |
| El glosario | `92-glosario.qmd` |
| La bibliografía | `referencias.bib` |
| Los colores y la tipografía | `estilos.scss` (claro) y `estilos-oscuro.scss` (oscuro) |
| Datos de los ejercicios | carpeta `datos/` |
| Figuras | carpeta `figuras/` (o `herramientas/figuras.py` si se generan con código) |

## 3. Texto, figuras y citas

```markdown
## Un apartado nuevo

Texto con **negrita**, *cursiva* y un [enlace](https://ejemplo.org).

![Pie de la figura](figuras/mi-figura.png){#fig-mi-figura fig-alt="Descripción para lectores de pantalla"}

Como muestra la @fig-mi-figura, … Según @nielsen1994, … (o entre paréntesis: [@nielsen1994]).
```

- **Citas**: la clave (`nielsen1994`) es la de `referencias.bib`. Para añadir una obra, copia
  una entrada parecida en ese fichero y cambia los datos. La lista de referencias se genera sola
  en formato APA.
- **Glosario**: añade en `92-glosario.qmd` un bloque `### Término {#gl-termino}` con la
  definición en la línea siguiente. La primera vez que aparezca el término en cada tema se
  enlaza solo.
- **Cajas**: `::: {.callout-tip}`, `::: {.callout-note}`, `::: {.callout-important}`, cerradas
  con `:::`. Añade `collapse="true"` para que salgan plegadas.

## 4. Actividades (copiar, pegar y adaptar)

Cada actividad necesita un identificador único que empiece por `#ia-`.

**Ordenar**

```markdown
::: {.ordenar #ia-t1-ciclo titulo="Ordena las fases"}
1. Primera fase
2. Segunda fase
3. Tercera fase
:::
```

**Clasificar** (`// texto` después de la respuesta es la explicación que aparece al corregir)

```markdown
::: {.clasificar #ia-t1-fidelidad titulo="¿Baja o alta fidelidad?" categorias="Baja|Alta"}
- Bocetos a lápiz → Baja
- Maqueta con colores definitivos → Alta // Tiene fidelidad visual completa.
:::
```

**Zonas sobre una imagen** (coordenadas en % de la imagen: izquierda, arriba, ancho, alto)

```markdown
::: {.zonas #ia-t2-zonas titulo="Encuentra los problemas" imagen="figuras/pantalla.svg" alt="Descripción de la imagen"}
- [5, 54, 34, 7] Campo sin etiqueta | si | Explicación.
- [0, 0, 100, 11] Cabecera | no | Explicación.
:::
```

**Escenario con decisiones** (cada `###` es una pantalla; los finales llevan `.final` y
`.bien`, `.regular` o `.mal`)

```markdown
::: {.escenario #ia-t9-caso titulo="La participante se bloquea"}
### Inicio {#t9-inicio}
¿Qué haces?

- [Opción A](#t9-a)
- [Opción B](#t9-b)

### Opción A {#t9-a .final .bien}
Por qué está bien.

### Opción B {#t9-b .final .mal}
Por qué no.
:::
```

**Preguntas de autoevaluación** (el asterisco marca la respuesta correcta)

```markdown
::: {.webex-check .webex-box}
1. La respuesta es {{< mcq "incorrecta" "*correcta" "otra" >}}
2. Escribe la palabra: {{< fitb "respuesta" "alternativa" >}}
:::
```

**Código de R con huecos** (se corrige al escribir; sin R en el navegador)

````markdown
```{.r .huecos respuestas='["median"]'}
______(c(3, 5, 9))
```

::: {.webex-solution boton="Ver solución"}
```{r}
median(c(3, 5, 9))
```
Explicación de la solución.
:::
````

**Laboratorio interactivo**: copia uno existente (busca `{.laboratorio}` en los capítulos) y
cambia los textos y los valores; los controles se crean con `Lab.rango`, `Lab.seleccion`,
`Lab.texto`, `Lab.casilla`, `Lab.color` y `Lab.boton`.

## 5. Publicar una versión con DOI

Cuando acumules cambios importantes, cambia `version:` en `CITATION.cff` y crea una *release*
en GitHub (*Releases* → *Draft a new release*, etiqueta `vX.Y.Z`). Zenodo le asigna un DOI de
versión; el DOI general del libro no cambia.
