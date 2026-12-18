/* Plainproof – provvalidering av artikeldata. Ren logik, inga nätverksanrop.
 *
 * Indata: en rad per egenskapsvärde, semikolonseparerad:
 *   artikelnr;klass;egenskap;värde;enhet
 * Högst tio artiklar bedöms. Reglerna är deterministiska: samma indata ger samma utfall.
 */
(function (root) {
  "use strict";

  var MAX_ARTICLES = 10;
  var NUM = /^-?\d+(\.\d+)?$/;
  var NUM_COMMA = /^-?\d+,\d+$/;

  var RULES = {
    E1: "Okänd klass",
    E2: "Utgången klass",
    E3: "Egenskapen hör inte till klassen",
    E4: "Värdet är inte ett tal",
    E5: "Fel eller saknad enhet",
    E6: "Värdet finns inte i värdelistan",
    E7: "Logiskt värde ska vara true eller false",
    E8: "Egenskap som krävs saknas",
    E9: "Egenskapen angiven flera gånger",
    E10: "Artikeln har rader med olika klasser",
    E11: "Raden har fel antal fält"
  };

  function trim(s) { return String(s).trim(); }

  function parse(text) {
    var rows = [];
    var lines = String(text || "").split(/\r?\n/);
    for (var i = 0; i < lines.length; i++) {
      var line = lines[i];
      var raw = line.trim();
      if (!raw || raw.charAt(0) === "#") { continue; }
      var sep = (line.indexOf(";") < 0 && line.indexOf("\t") >= 0) ? "\t" : ";";
      var cells = line.split(sep).map(trim);
      if (cells[0].toLowerCase() === "artikelnr") { continue; }
      if (cells.length === 4) { cells.push(""); }
      rows.push({ line: i + 1, raw: raw, cells: cells });
    }
    return rows;
  }

  function findFeatureName(model, code) {
    var codes = Object.keys(model.classes);
    for (var i = 0; i < codes.length; i++) {
      var f = model.classes[codes[i]].features;
      if (f && f[code]) { return f[code].name; }
    }
    return null;
  }

  function findValueByLabel(values, text) {
    var codes = Object.keys(values);
    var t = String(text).toLowerCase();
    for (var i = 0; i < codes.length; i++) {
      if (values[codes[i]].toLowerCase() === t) { return codes[i]; }
    }
    return null;
  }

  function checkArticle(art, model) {
    var rows = art.rows;
    var clsCode = rows[0].cls;
    art.cls = clsCode;
    art.className = null;

    function err(code, line, msg) { art.errors.push({ code: code, line: line, msg: msg }); }

    for (var k = 1; k < rows.length; k++) {
      if (rows[k].cls !== clsCode) {
        err("E10", rows[k].line, "Raden anger klass " + rows[k].cls + " men artikelns första rad anger " + clsCode + ". En artikel har en klass.");
        break;
      }
    }

    var cls = model.classes[clsCode];
    if (!cls) {
      err("E1", rows[0].line, "Klassen " + clsCode + " finns inte i modellen.");
      return art;
    }
    art.className = cls.name;
    if (cls.retiredIn) {
      err("E2", rows[0].line, "Klassen " + clsCode + " (" + cls.name + ") är utgången i " + cls.retiredIn + " och ersatt av " + cls.replacedBy + ". Egenskaperna är inte bedömda.");
      return art;
    }

    var seen = {};
    rows.forEach(function (r) {
      if (r.cls !== clsCode) { return; }
      var f = cls.features[r.feature];
      if (!f) {
        var other = findFeatureName(model, r.feature);
        err("E3", r.line, other
          ? "Egenskapen " + r.feature + " (" + other + ") hör inte till klassen " + clsCode + " (" + cls.name + ")."
          : "Egenskapen " + r.feature + " finns inte i modellen.");
        return;
      }
      if (seen[r.feature]) {
        err("E9", r.line, "Egenskapen " + r.feature + " (" + f.name + ") är redan angiven för artikeln.");
        return;
      }
      seen[r.feature] = true;

      if (f.type === "N") {
        if (!NUM.test(r.value)) {
          err("E4", r.line, NUM_COMMA.test(r.value)
            ? f.name + ": \"" + r.value + "\" har decimalkomma. Använd punkt."
            : f.name + ": \"" + r.value + "\" är inte ett tal. Enheten hör hemma i enhetsfältet.");
        } else if ((f.unit || "") !== r.unit) {
          err("E5", r.line, f.unit
            ? f.name + ": enheten ska vara " + f.unit + (r.unit ? ", inte " + r.unit + "." : ", men fältet är tomt.")
            : f.name + " har ingen enhet. Töm enhetsfältet.");
        }
      } else if (f.type === "A") {
        if (!f.values[r.value]) {
          var hit = findValueByLabel(f.values, r.value);
          err("E6", r.line, f.name + ": \"" + r.value + "\" är inte en värdekod." + (hit ? " Menas " + hit + " (" + f.values[hit] + ")?" : " Tillåtna: " + Object.keys(f.values).join(", ") + "."));
        } else if (r.unit) {
          err("E5", r.line, f.name + " har ingen enhet. Töm enhetsfältet.");
        }
      } else if (f.type === "L") {
        if (r.value !== "true" && r.value !== "false") {
          err("E7", r.line, f.name + ": \"" + r.value + "\" ska vara true eller false.");
        } else if (r.unit) {
          err("E5", r.line, f.name + " har ingen enhet. Töm enhetsfältet.");
        }
      }
    });

    (cls.mandatory || []).forEach(function (code) {
      if (!seen[code]) {
        err("E8", null, "Egenskapen " + code + " (" + cls.features[code].name + ") krävs i demoprofilen men saknas.");
      }
    });
    return art;
  }

  function validate(text, model) {
    var rows = parse(text);
    var order = [], byId = {}, malformed = [], skipped = [];
    var skippedSeen = {};
    rows.forEach(function (r) {
      if (r.cells.length !== 5 || !r.cells[0]) {
        malformed.push({ code: "E11", line: r.line, msg: "Raden ska ha fem fält: artikelnr;klass;egenskap;värde;enhet." });
        return;
      }
      var id = r.cells[0];
      if (!byId[id]) {
        if (order.length >= MAX_ARTICLES) {
          if (!skippedSeen[id]) { skippedSeen[id] = true; skipped.push(id); }
          return;
        }
        byId[id] = { id: id, rows: [], errors: [] };
        order.push(id);
      }
      byId[id].rows.push({ line: r.line, cls: r.cells[1], feature: r.cells[2], value: r.cells[3], unit: r.cells[4] });
    });

    var articles = order.map(function (id) { return checkArticle(byId[id], model); });
    var errorCount = malformed.length;
    var clean = 0;
    articles.forEach(function (a) {
      errorCount += a.errors.length;
      if (a.errors.length === 0) { clean++; }
    });
    return {
      articles: articles,
      malformed: malformed,
      skipped: skipped,
      articleCount: articles.length,
      cleanCount: clean,
      errorCount: errorCount
    };
  }

  /* Jämför ett utfall med facit. Ger antal inlagda fel som hittades, missade och falsklarm. */
  function scoreAgainstFacit(result, facit) {
    var found = 0, missed = 0, falseAlarms = 0, expectedTotal = 0;
    var byId = {};
    result.articles.forEach(function (a) { byId[a.id] = a; });
    facit.forEach(function (f) {
      var got = (byId[f.id] ? byId[f.id].errors : []).map(function (e) { return e.code; });
      var left = got.slice();
      expectedTotal += f.expected.length;
      f.expected.forEach(function (code) {
        var i = left.indexOf(code);
        if (i >= 0) { found++; left.splice(i, 1); } else { missed++; }
      });
      falseAlarms += left.length;
    });
    return { expected: expectedTotal, found: found, missed: missed, falseAlarms: falseAlarms };
  }

  var api = { validate: validate, parse: parse, scoreAgainstFacit: scoreAgainstFacit, RULES: RULES, MAX_ARTICLES: MAX_ARTICLES };
  if (typeof module !== "undefined" && module.exports) { module.exports = api; }
  else { root.PlainproofValidator = api; }
})(typeof window !== "undefined" ? window : this);
