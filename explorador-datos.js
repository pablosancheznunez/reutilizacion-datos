/* Explorador de datos sin programar: carga un CSV del libro (o uno tuyo), filtra, agrupa,
   resume y dibuja el resultado. Usa Arquero (incluido en el libro, licencia BSD-3) y
   muestra el código de R equivalente a cada paso. */
(function () {
  "use strict";
  var raiz = document.getElementById("explorador-datos");
  if (!raiz || !window.aq) return;
  var aq = window.aq, op = aq.op;

  var CONJUNTOS = {
    prestamos: { nombre: "Préstamos de bibliotecas municipales (práctica, con errores)", url: "datos/prestamos_bibliotecas_practica.csv", sep: ",", cod: "utf-8", r: 'read.csv("datos/prestamos_bibliotecas_practica.csv")' },
    madrid: { nombre: "Bibliotecas públicas municipales de Madrid (datos abiertos, Latin-1)", url: "datos/bibliotecas_madrid_2026-11-24.csv", sep: ";", cod: "windows-1252", r: 'read.csv("datos/bibliotecas_madrid_2026-11-24.csv", sep = ";", fileEncoding = "latin1")',
      columnas: ["PK", "NOMBRE", "BARRIO", "DISTRITO", "CODIGO-POSTAL", "LATITUD", "LONGITUD", "ACCESIBILIDAD"] }
  };
  function esc(t) { return String(t == null ? "" : t).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }

  raiz.innerHTML =
    '<div class="ex-fila"><label>Datos <select id="ex-datos">' +
    Object.keys(CONJUNTOS).map(function (k) { return '<option value="' + k + '">' + esc(CONJUNTOS[k].nombre) + "</option>"; }).join("") +
    '<option value="propio">Un CSV de mi ordenador…</option></select></label>' +
    '<input type="file" id="ex-fichero" accept=".csv,text/csv" hidden aria-label="Elegir un fichero CSV"></div>' +
    '<div class="ex-estado" role="status" aria-live="polite"></div>' +
    '<fieldset class="ex-pasos"><legend>Pasos</legend>' +
    '<div class="ex-fila"><span class="ex-num">1</span><label>Filtrar <select id="ex-fcol"></select></label>' +
    '<select id="ex-fop" aria-label="Condición"><option value="">(sin filtro)</option><option value="eq">es igual a</option><option value="ne">no es igual a</option><option value="has">contiene</option><option value="gt">mayor que</option><option value="lt">menor que</option><option value="na">está vacío</option><option value="nna">no está vacío</option></select>' +
    '<input type="text" id="ex-fval" aria-label="Valor del filtro" size="12"></div>' +
    '<div class="ex-fila"><span class="ex-num">2</span><label>Agrupar por <select id="ex-gcol"></select></label>' +
    '<label class="ex-chk"><input type="checkbox" id="ex-norm"> unificar mayúsculas y espacios</label></div>' +
    '<div class="ex-fila"><span class="ex-num">3</span><label>Resumir <select id="ex-fun"><option value="n">número de filas</option><option value="sum">suma de</option><option value="mean">media de</option><option value="max">máximo de</option></select></label>' +
    '<select id="ex-vcol" aria-label="Columna que se resume"></select></div>' +
    '<div class="ex-fila"><span class="ex-num">4</span><label>Ordenar <select id="ex-ord"><option value="desc">de mayor a menor</option><option value="asc">de menor a mayor</option><option value="grupo">por el grupo</option></select></label></div>' +
    "</fieldset>" +
    '<div class="ex-resultado"><div class="ex-grafico"></div><div class="ex-tabla"></div></div>' +
    '<details class="ex-r"><summary>El mismo análisis en R</summary><pre><code></code></pre></details>' +
    '<p class="ex-pista"></p>';

  var $ = function (s) { return raiz.querySelector(s); };
  var tabla = null, info = null, codigoLectura = "";

  function opciones(sel, cols, vacio) {
    sel.innerHTML = (vacio ? '<option value="">' + vacio + "</option>" : "") + cols.map(function (c) { return '<option value="' + esc(c) + '">' + esc(c) + "</option>"; }).join("");
  }
  function numericas() {
    return tabla.columnNames().filter(function (c) {
      var v = tabla.array(c).filter(function (x) { return x !== null && x !== undefined && x !== ""; });
      return v.length && v.filter(function (x) { return typeof x === "number"; }).length >= 0.8 * v.length;
    });
  }
  function carga(texto, conj) {
    try {
      tabla = aq.fromCSV(texto, { delimiter: conj.sep });
      if (conj.columnas) tabla = tabla.select(conj.columnas.filter(function (c) { return tabla.columnNames().indexOf(c) >= 0; }));
    } catch (e) { $(".ex-estado").textContent = "No se ha podido leer el CSV: " + e.message; return; }
    // Columnas casi numéricas leídas como texto (por un «n/d», por ejemplo): se pasan a número
    var objs = tabla.objects(), cambio = false;
    tabla.columnNames().forEach(function (c) {
      var v = objs.map(function (o) { return o[c]; }).filter(function (x) { return x !== null && x !== undefined && x !== ""; });
      if (!v.length || v.every(function (x) { return typeof x === "number"; })) return;
      var esNum = function (x) { return typeof x === "number" || /^-?\d+([.,]\d+)?$/.test(String(x).trim()); };
      if (v.filter(esNum).length >= 0.8 * v.length) {
        cambio = true;
        objs.forEach(function (o) { var x = o[c]; o[c] = x === null || x === undefined || x === "" ? null : esNum(x) ? +String(x).replace(",", ".") : x; });
      }
    });
    if (cambio) tabla = aq.from(objs);
    info = conj; codigoLectura = conj.r;
    var cols = tabla.columnNames(), nums = numericas();
    opciones($("#ex-fcol"), cols);
    opciones($("#ex-gcol"), cols, "(sin agrupar)");
    opciones($("#ex-vcol"), nums.length ? nums : cols);
    var prefer = ["municipio", "DISTRITO"].filter(function (c) { return cols.indexOf(c) >= 0; })[0];
    if (prefer) $("#ex-gcol").value = prefer;
    if (nums.indexOf("prestamos") >= 0) { $("#ex-fun").value = "sum"; $("#ex-vcol").value = "prestamos"; } else { $("#ex-fun").value = "n"; }
    $(".ex-estado").textContent = tabla.numRows() + " filas y " + cols.length + " columnas cargadas.";
    calcula();
  }
  function cargaUrl(k) {
    var c = CONJUNTOS[k];
    $(".ex-estado").textContent = "Cargando…";
    fetch(c.url).then(function (r) { return r.arrayBuffer(); }).then(function (b) {
      carga(new TextDecoder(c.cod).decode(b), c);
    }).catch(function () { $(".ex-estado").textContent = "No se ha podido descargar el fichero."; });
  }

  function calcula() {
    if (!tabla) return;
    var t = tabla, r = ["datos <- " + codigoLectura];
    var fcol = $("#ex-fcol").value, fop = $("#ex-fop").value, fval = $("#ex-fval").value.trim();
    var gcol = $("#ex-gcol").value, norm = $("#ex-norm").checked;
    var fun = $("#ex-fun").value, vcol = $("#ex-vcol").value, ord = $("#ex-ord").value;
    var num = fval !== "" && !isNaN(+fval.replace(",", ".")) ? +fval.replace(",", ".") : null;
    var rcol = /^[A-Za-z.][A-Za-z0-9._]*$/.test(fcol) ? fcol : "`" + fcol + "`";
    var rlit = num !== null ? String(num) : JSON.stringify(fval);
    if (fop) {
      var f = {
        eq: function (d) { return d == null ? false : String(d) === fval || (num !== null && d === num); },
        ne: function (d) { return !(d == null ? false : String(d) === fval || (num !== null && d === num)); },
        has: function (d) { return d != null && String(d).toLowerCase().indexOf(fval.toLowerCase()) >= 0; },
        gt: function (d) { return typeof d === "number" && num !== null && d > num; },
        lt: function (d) { return typeof d === "number" && num !== null && d < num; },
        na: function (d) { return d == null || d === ""; },
        nna: function (d) { return !(d == null || d === ""); }
      }[fop];
      var vals = t.array(fcol), keep = [];
      for (var i = 0; i < vals.length; i++) if (f(vals[i])) keep.push(i);
      t = t.reify ? t : t;
      t = aq.from(keep.map(function (i) { return t.object(i); }));
      var cond = {
        eq: "datos$" + rcol + " == " + rlit, ne: "datos$" + rcol + " != " + rlit,
        has: 'grepl(' + JSON.stringify(fval) + ', datos$' + rcol + ', ignore.case = TRUE)',
        gt: "datos$" + rcol + " > " + rlit, lt: "datos$" + rcol + " < " + rlit,
        na: "is.na(datos$" + rcol + ")", nna: "!is.na(datos$" + rcol + ")"
      }[fop];
      r.push("datos <- datos[" + cond + ", ]");
    }
    var filas;
    if (gcol) {
      var gr = /^[A-Za-z.][A-Za-z0-9._]*$/.test(gcol) ? gcol : "`" + gcol + "`";
      var objs = t.objects(), grupos = {};
      if (norm) r.push("datos$" + gr + " <- tools::toTitleCase(tolower(trimws(datos$" + gr + ")))");
      objs.forEach(function (o) {
        var k = o[gcol] == null || o[gcol] === "" ? "(vacío)" : String(o[gcol]);
        if (norm) k = k.trim().toLowerCase().replace(/\s+/g, " ").replace(/(^|\s)\S/g, function (m) { return m.toUpperCase(); });
        (grupos[k] = grupos[k] || []).push(o[vcol]);
      });
      filas = Object.keys(grupos).map(function (k) {
        var v = grupos[k], nums = v.filter(function (x) { return typeof x === "number"; });
        var val = fun === "n" ? v.length : !nums.length ? null :
          fun === "sum" ? nums.reduce(function (a, b) { return a + b; }, 0) :
          fun === "mean" ? nums.reduce(function (a, b) { return a + b; }, 0) / nums.length :
          Math.max.apply(null, nums);
        return { grupo: k, valor: val, n: v.length, vacios: v.length - nums.length };
      });
      var vr = /^[A-Za-z.][A-Za-z0-9._]*$/.test(vcol) ? vcol : "`" + vcol + "`";
      r.push(fun === "n" ? "resultado <- as.data.frame(table(" + gr + " = datos$" + gr + "))" :
        "resultado <- aggregate(" + vr + " ~ " + gr + ", data = datos, FUN = " + { sum: "sum", mean: "mean", max: "max" }[fun] + ")");
    } else {
      var v2 = t.array(vcol).filter(function (x) { return typeof x === "number"; });
      var val2 = fun === "n" ? t.numRows() : !v2.length ? null : fun === "sum" ? v2.reduce(function (a, b) { return a + b; }, 0) : fun === "mean" ? v2.reduce(function (a, b) { return a + b; }, 0) / v2.length : Math.max.apply(null, v2);
      filas = [{ grupo: "Todas las filas", valor: val2, n: t.numRows(), vacios: t.numRows() - v2.length }];
      r.push(fun === "n" ? "nrow(datos)" : { sum: "sum", mean: "mean", max: "max" }[fun] + "(datos$" + vcol + ", na.rm = TRUE)");
    }
    if (ord === "desc") filas.sort(function (a, b) { return (b.valor || 0) - (a.valor || 0); });
    else if (ord === "asc") filas.sort(function (a, b) { return (a.valor || 0) - (b.valor || 0); });
    else filas.sort(function (a, b) { return a.grupo.localeCompare(b.grupo, "es"); });
    if (gcol && ord !== "grupo") r.push("resultado <- resultado[order(" + (ord === "desc" ? "-" : "") + "resultado[[2]]), ]");
    pinta(filas, fun, vcol);
    $(".ex-r code").textContent = r.join("\n");
    var pista = "";
    if (gcol) {
      var claves = filas.map(function (f) { return f.grupo.trim().toLowerCase(); });
      if (claves.some(function (k, i) { return claves.indexOf(k) !== i; })) pista = "Aparecen grupos repetidos que solo se diferencian en mayúsculas o espacios (por ejemplo, «Getafe» y «getafe»): es un problema de calidad. Marca «unificar mayúsculas y espacios» y mira cómo cambia el resultado.";
    }
    if (filas.some(function (f) { return f.vacios > 0; }) && fun !== "n") pista += (pista ? " " : "") + "En «" + vcol + "» hay valores vacíos o que no son números (como «n/d»): no cuentan en la suma ni en la media. En R tendrías que convertirlos a <code>NA</code> y usar <code>na.rm = TRUE</code>.";
    $(".ex-pista").innerHTML = pista;
  }

  function fmt(v) { return v == null ? "—" : (Math.round(v * 100) / 100).toLocaleString("es-ES"); }
  function pinta(filas, fun, vcol) {
    var etiqueta = { n: "Número de filas", sum: "Suma de " + vcol, mean: "Media de " + vcol, max: "Máximo de " + vcol }[fun];
    var top = filas.slice(0, 15), max = Math.max.apply(null, top.map(function (f) { return f.valor || 0; }).concat([1]));
    var ancho = 520, alto = 26 * top.length + 30, izq = 170;
    var svg = '<svg viewBox="0 0 ' + ancho + " " + alto + '" role="img" aria-label="Gráfico de barras: ' + esc(etiqueta) + ' por grupo">';
    top.forEach(function (f, i) {
      var w = (ancho - izq - 70) * (f.valor || 0) / max, y = 10 + i * 26;
      svg += '<text x="' + (izq - 8) + '" y="' + (y + 15) + '" text-anchor="end" font-size="12" fill="currentColor">' + esc(f.grupo.length > 24 ? f.grupo.slice(0, 23) + "…" : f.grupo) + "</text>" +
        '<rect x="' + izq + '" y="' + y + '" width="' + Math.max(1, w) + '" height="18" rx="3" fill="#2a78d6"></rect>' +
        '<text x="' + (izq + w + 6) + '" y="' + (y + 14) + '" font-size="12" fill="currentColor">' + fmt(f.valor) + "</text>";
    });
    svg += "</svg>";
    $(".ex-grafico").innerHTML = (filas.length > 15 ? '<p class="ex-nota">Se muestran los 15 primeros grupos de ' + filas.length + ".</p>" : "") + svg;
    $(".ex-tabla").innerHTML = '<table class="table table-sm"><caption>' + esc(etiqueta) + '</caption><thead><tr><th scope="col">Grupo</th><th scope="col">' + esc(etiqueta) + '</th><th scope="col">Filas</th></tr></thead><tbody>' +
      filas.map(function (f) { return "<tr><td>" + esc(f.grupo) + "</td><td>" + fmt(f.valor) + "</td><td>" + f.n + "</td></tr>"; }).join("") + "</tbody></table>";
  }

  $("#ex-datos").addEventListener("change", function () {
    if (this.value === "propio") { $("#ex-fichero").click(); return; }
    cargaUrl(this.value);
  });
  $("#ex-fichero").addEventListener("change", function () {
    var f = this.files[0]; if (!f) return;
    f.text().then(function (t) {
      var sep = (t.split("\n")[0].match(/;/g) || []).length > (t.split("\n")[0].match(/,/g) || []).length ? ";" : ",";
      carga(t, { nombre: f.name, sep: sep, r: 'read.csv("' + f.name + '"' + (sep === ";" ? ', sep = ";"' : "") + ")" });
    });
  });
  ["#ex-fcol", "#ex-fop", "#ex-gcol", "#ex-norm", "#ex-fun", "#ex-vcol", "#ex-ord"].forEach(function (s) { $(s).addEventListener("change", calcula); });
  $("#ex-fval").addEventListener("input", calcula);
  cargaUrl("prestamos");
})();
