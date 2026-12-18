/* Plainproof – provvalidering av artikeldata. Gränssnitt. Inga nätverksanrop, kakor eller lagring. */
(function () {
  "use strict";

  var M = window.PlainproofModel;
  var V = window.PlainproofValidator;
  var input = document.getElementById("rows");
  var out = document.getElementById("out");
  var runBtn = document.getElementById("run");
  var resetBtn = document.getElementById("reset");
  if (!M || !V || !input || !out || !runBtn) { return; }

  function esc(s) {
    return String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  }

  function normalise(s) { return String(s).replace(/\r\n/g, "\n").trim(); }

  function render(result, isExample) {
    var h = [];
    var bad = result.articleCount - result.cleanCount;
    var assessedLabel = result.articleCount === 1 ? "artikel bedömd" : "artiklar bedömda";
    var errorLabel = bad === 1 ? "artikel med fel" : "artiklar med fel";
    h.push("<h3>Resultat</h3>");
    h.push('<div class="kpis">');
    h.push('<div class="kpi"><span class="kpi-value">' + result.articleCount + '</span><span class="kpi-label">' + assessedLabel + '</span></div>');
    h.push('<div class="kpi ok"><span class="kpi-value">' + result.cleanCount + '</span><span class="kpi-label">utan anmärkning</span></div>');
    h.push('<div class="kpi' + (bad ? " bad" : "") + '"><span class="kpi-value">' + bad + '</span><span class="kpi-label">' + errorLabel + " (" + result.errorCount + " fel totalt)</span></div>");
    h.push("</div>");

    if (isExample) {
      var s = V.scoreAgainstFacit(result, M.FACIT);
      h.push('<p><strong>Mot facit:</strong> ' + s.found + " av " + s.expected + " inlagda fel hittade, " + s.missed + " missade, " + s.falseAlarms + ' falsklarm. <a href="exempel/facit.html">Se facit</a>.</p>');
    } else {
      h.push('<p class="small">Du har ändrat exempeldata, så jämförelsen mot facit visas inte. Bedömningen görs mot demomodellen på den här sidan.</p>');
    }

    if (result.articleCount === 0 && result.malformed.length === 0) {
      h.push("<p>Inga rader att bedöma.</p>");
    }

    if (result.articleCount > 0) {
      h.push('<div class="tablewrap"><table><thead><tr><th>Artikel</th><th>Klass</th><th>Utfall</th><th>Anmärkning</th></tr></thead><tbody>');
      result.articles.forEach(function (a) {
        var cls = esc(a.cls) + (a.className ? " · " + esc(a.className) : "");
        if (a.errors.length === 0) {
          h.push('<tr class="fair"><td>' + esc(a.id) + "</td><td>" + cls + "</td><td>Godkänd</td><td>" + a.rows.length + " rader utan anmärkning</td></tr>");
        } else {
          var notes = a.errors.map(function (e) {
            return "<li><strong>" + e.code + " " + esc(V.RULES[e.code]) + "</strong>" + (e.line ? " (rad " + e.line + ")" : "") + ": " + esc(e.msg) + "</li>";
          }).join("");
          h.push('<tr class="hit"><td>' + esc(a.id) + "</td><td>" + cls + "</td><td>Fel</td><td><ul>" + notes + "</ul></td></tr>");
        }
      });
      h.push("</tbody></table></div>");
    }

    if (result.malformed.length) {
      h.push("<p><strong>Rader som inte gick att läsa:</strong></p><ul>");
      result.malformed.forEach(function (e) { h.push("<li>Rad " + e.line + ": " + esc(e.msg) + "</li>"); });
      h.push("</ul>");
    }
    if (result.skipped.length) {
      h.push('<p class="small">Provet bedömer högst ' + V.MAX_ARTICLES + " artiklar. Inte bedömda: " + esc(result.skipped.join(", ")) + ".</p>");
    }

    h.push('<div class="next"><p>Det här är en demo mot en påhittad modell med fyra produktsorter. En katalogkörning görs mot hela den officiella modellen och utgår från era datablad och Excel-listor. <a href="pris.html">Se pris och vad som ingår</a>.</p></div>');

    out.innerHTML = h.join("");
    out.hidden = false;
  }

  function run() {
    var text = input.value;
    var result = V.validate(text, M.MODEL);
    render(result, normalise(text) === normalise(M.EXAMPLE));
  }

  function clearResult() {
    out.hidden = true;
    out.innerHTML = "";
  }

  input.value = M.EXAMPLE;
  input.addEventListener("input", clearResult);
  runBtn.addEventListener("click", run);
  if (resetBtn) {
    resetBtn.addEventListener("click", function () {
      input.value = M.EXAMPLE;
      clearResult();
    });
  }
})();
