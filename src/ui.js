(function () {
  "use strict";
  var E = window.GajEngine, MODEL = window.GAJ_MODEL; var REF = window.GAJ_REF; E.setup(MODEL, REF);
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var NS = "http://www.w3.org/2000/svg";
  var STORE_KEY = "stitchwise.state.v4";
  function el(tag, attrs, kids) {
    var n = document.createElement(tag);
    Object.keys(attrs || {}).forEach(function (k) {
      if (k === "text") n.textContent = attrs[k];
      else if (k === "class") n.className = attrs[k];
      else n.setAttribute(k, attrs[k]);
    });
    (kids || []).forEach(function (c) { if (c) n.appendChild(typeof c === "string" ? document.createTextNode(c) : c); });
    return n;
  }
  function svg(tag, attrs) {
    var n = document.createElementNS(NS, tag);
    Object.keys(attrs || {}).forEach(function (k) { n.setAttribute(k, attrs[k]); });
    return n;
  }
  function clone(o) { return JSON.parse(JSON.stringify(o)); }
  function merge(t, p) {
    Object.keys(p).forEach(function (k) {
      if (p[k] && typeof p[k] === "object" && !Array.isArray(p[k]) && t[k] && typeof t[k] === "object") merge(t[k], p[k]);
      else t[k] = p[k];
    });
  }

  // ---------- garment icons (outline silhouettes, 48 x 48) ----------
  var ICONS = {
    shirt: ["M17 8 L9 12 L6 27 L11 28 L13 19 V41 H35 V19 L37 28 L42 27 L39 12 L31 8", "M17 8 L24 15 L31 8", "M24 15 V41", "M24 22 h.01", "M24 28 h.01", "M24 34 h.01"],
    kurta: ["M18 7 L9 11 L6 27 L11 28 L13 19 V44 H35 V19 L37 28 L42 27 L39 11 L30 7", "M18 7 Q24 12 30 7", "M24 10 V25", "M13 44 V37", "M35 44 V37", "M24 29 h.01"],
    sherwani: ["M18 6 L9 10 L6 26 L11 27 L13 17 L11 44 H37 L35 17 L37 27 L42 26 L39 10 L30 6", "M18 6 V10 H30 V6", "M24 10 V44", "M20 16 h.01", "M20 22 h.01", "M20 28 h.01", "M20 34 h.01", "M20 40 h.01"],
    blazer: ["M17 7 L9 11 L6 26 L11 27 L13 18 V38 H35 V18 L37 27 L42 26 L39 11 L31 7", "M17 7 L24 28 L31 7", "M20 14 L16 20", "M28 14 L32 20", "M24 33 h.01", "M15 32 h5", "M28 32 h5"],
    shacket: ["M17 7 L9 11 L6 26 L11 27 L13 18 V40 H35 V18 L37 27 L42 26 L39 11 L31 7", "M17 7 L24 18 L31 7", "M24 18 V40", "M20 23 h.01", "M20 29 h.01", "M20 35 h.01", "M15 32 h5", "M28 32 h5"],
    jodhpuri: ["M18 6 L9 10 L6 26 L11 27 L13 17 V40 H35 V17 L37 27 L42 26 L39 10 L30 6", "M18 6 V9 H30 V6", "M24 9 V40", "M20 15 h.01", "M20 21 h.01", "M20 27 h.01", "M20 33 h.01", "M15 31 h5", "M28 31 h5"],
    indowestern: ["M18 7 L9 11 L6 27 L11 28 L13 19 V43 H35 V19 L37 28 L42 27 L39 11 L30 7", "M18 7 L24 12 L30 7", "M24 12 L34 34", "M28 21 h.01", "M31 28 h.01", "M13 43 L9 43"],
    pant: ["M14 6 H34 L36 42 H26 L24 18 L22 42 H12 Z", "M14 10 H34"],
    pajama: ["M13 6 H35 L40 42 H27 L24 19 L21 42 H8 Z", "M13.4 10 H34.6", "M21 10 V16", "M27 10 V16"],
    aligarh: ["M12 6 H36 C40 18 38 28 33 42 H27 L24 20 L21 42 H15 C10 28 8 18 12 6 Z", "M12.4 10 H35.6", "M15 37 H21", "M15 39.5 H21", "M27 37 H33", "M27 39.5 H33"],
    salwaar: ["M15 6 H33 L44 42 H27 L24 17 L21 42 H4 Z", "M15.6 10 H32.4", "M19 13 L13 38", "M29 13 L35 38"]
  };
  function icon(style) {
    var s = svg("svg", { class: "ico", viewBox: "0 0 48 48", fill: "none", stroke: "currentColor", "stroke-width": "1.7", "stroke-linecap": "round", "stroke-linejoin": "round", "aria-hidden": "true" });
    (ICONS[style] || []).forEach(function (d) { s.appendChild(svg("path", { d: d })); });
    return s;
  }
  function tickIcon() {
    var s = svg("svg", { viewBox: "0 0 12 12", fill: "none", stroke: "currentColor", "stroke-width": "2", "stroke-linecap": "round", "stroke-linejoin": "round", "aria-hidden": "true" });
    s.appendChild(svg("path", { d: "M2.5 6.3 L5 8.8 L9.5 3.4" }));
    return s;
  }

  // ---------- state ----------
  function side(style, fabric, length, width) {
    return { style: style, fabric: fabric, fabricManual: false, length: length || "", width: width == null ? null : width,
      widthAssumed: false, useHeight: false, extras: [], opts: style ? E.defaultOpts(side.kind, style) : {}, halfLen: "", halfLenAssumed: false };
  }
  function mk(kind, style, fabric, length, width, opts) {
    side.kind = kind;
    var s = side(style, fabric, length, width);
    if (opts) Object.keys(opts).forEach(function (k) { s.opts[k] = opts[k]; });
    return s;
  }
  var EXAMPLE = {
    unit: "in", fit: 1, height: "5'8\"", answers: {}, generated: true,
    values: { collar: "15.5", neck: "15", shoulder: "17.5", bicep: "13", arm: "25", chest: "40", stomach: "38", waist: "36",
      hips: "40", thigh: "24", knee: "16", hem: "16", jhola: "11.5" },
    upper: mk("upper", "kurta", "shirting", "40", 44, { kurta_length: "normal", collar_type: "chinese", daman: "round" }),
    lower: mk("lower", "pant", "suiting", "40", 58, { cut: "straight" })
  };
  var state = clone(EXAMPLE);
  var isExample = true;

  function setPath(path, v) {
    if (path === "height") state.height = v;
    else if (path.indexOf(".") > 0) { var p = path.split("."); state[p[0]][p[1]] = v; }
    else state.values[path] = v;
  }
  function getPath(path) {
    if (path === "height") return state.height;
    if (path.indexOf(".") > 0) { var p = path.split("."); return state[p[0]][p[1]]; }
    return state.values[path];
  }
  function stdWidth(fabric, w) { return E.FABRICS[fabric].widths.indexOf(w) >= 0; }
  function STY(kind, key) { return E.styleInfo(kind, key); }

  // ---------- build static form pieces ----------
  function buildStyles(kind) {
    var box = $("#styles-" + kind), G = E.GARMENTS[kind];
    G.order.forEach(function (key) {
      var s = G.styles[key];
      box.appendChild(el("button", { type: "button", class: "style-card", "data-kind": kind, "data-style": key, "aria-pressed": "false" }, [
        el("span", { class: "tick" }, [tickIcon()]), icon(key),
        el("span", { class: "nm", text: s.label }), el("span", { class: "sb", text: s.sub })
      ]));
    });
  }
  buildStyles("upper"); buildStyles("lower");

  function unitSpan() { return el("span", { class: "u", text: "in" }); }
  function buildGrid(kind) {
    var grid = $("#grid-" + kind);
    E.MEASURE[kind].forEach(function (k) {
      var f = E.FIELDS[k], hint = f.hint;
      if (k === "waist") hint += kind === "lower" ? ". The same waist is used for upper wear." : ". The same waist is used for bottom wear.";
      grid.appendChild(el("div", { class: "field", "data-field": k }, [
        el("label", { for: "in-" + kind + "-" + k, text: f.label }),
        el("div", { class: "inp" }, [el("input", { id: "in-" + kind + "-" + k, "data-key": k, inputmode: "decimal", autocomplete: "off", placeholder: "0" }), unitSpan()]),
        el("p", { class: "hint", text: hint }),
        el("p", { class: "ferr", hidden: "", "data-errkey": k })
      ]));
    });
    // length (and half-sleeve length for a half-sleeve shirt) belong with the body measurements
    var row = el("div", { class: "block lenrow", id: "lenrow-" + kind }, [
      el("div", { class: "row-between" }, [
        el("div", { class: "field", "data-field": kind + ".length" }, [
          el("label", { for: "in-len-" + kind, id: "ll-" + kind, text: "Length" }),
          el("div", { class: "inp" }, [el("input", { id: "in-len-" + kind, "data-key": kind + ".length", inputmode: "decimal", autocomplete: "off", placeholder: "0" }), unitSpan()]),
          el("p", { class: "hint", text: kind === "upper" ? "From the top of the shoulder to the hem." : "From the waist to the hem." }),
          el("p", { class: "ferr", hidden: "", "data-errkey": kind + ".length" })
        ]),
        el("button", { type: "button", class: "linkbtn", "data-heightlink": kind, id: "hl-" + kind, text: "Estimate from my height" })
      ]),
      el("div", { class: "est", id: "est-" + kind, hidden: "" })
    ]);
    if (kind === "upper") {
      row.appendChild(el("div", { class: "field", id: "half-field", "data-field": "upper.halfLen", style: "max-width:240px" }, [
        el("label", { for: "in-halflen", text: "Half-sleeve length" }),
        el("div", { class: "inp" }, [el("input", { id: "in-halflen", "data-key": "upper.halfLen", inputmode: "decimal", autocomplete: "off", placeholder: "10" }), unitSpan()]),
        el("p", { class: "hint", text: "From the shoulder seam down the sleeve. A standard half sleeve is about 10 in." }),
        el("p", { class: "ferr", hidden: "", "data-errkey": "upper.halfLen" })
      ]));
    }
    grid.parentNode.appendChild(row);
  }
  buildGrid("upper"); buildGrid("lower");

  E.FIT_NAMES.forEach(function (n, i) {
    $("#fit-chips").appendChild(el("button", { type: "button", class: "chip", "data-fit": String(i), "aria-pressed": "false", text: n }));
  });

  function buildCloth(kind) {
    var box = el("div", { class: "block", id: "cloth-" + kind }, [el("h3", { id: "ch-" + kind, text: "" })]);
    box.appendChild(el("div", { class: "optgroups", id: "optg-" + kind }));
    box.appendChild(el("div", { class: "group-label", id: "fl-" + kind, text: "Choose your fabric" }));
    var fab = el("div", { class: "fabrics", role: "group", "aria-labelledby": "fl-" + kind, id: "fabrics-" + kind });
    E.FABRIC_ORDER.forEach(function (f) {
      var F = E.FABRICS[f];
      fab.appendChild(el("button", { type: "button", class: "fabric", "data-kind": kind, "data-fabric": f, "aria-pressed": "false" }, [
        el("span", { class: "rec", id: "rec-" + kind + "-" + f, text: "Suggested", hidden: "" }),
        el("span", { class: "fn", text: F.label }), el("span", { class: "fa", text: F.about }), el("span", { class: "fw", text: F.width_note })
      ]));
    });
    box.appendChild(fab);
    box.appendChild(el("div", { class: "wrow", id: "wrow-" + kind }));
    box.appendChild(el("p", { class: "ferr", hidden: "", "data-errkey": kind + ".width" }));
    $("#cloth-blocks").appendChild(box);
  }
  buildCloth("upper"); buildCloth("lower");

  function renderOptions(kind) {
    var box = $("#optg-" + kind), s = state[kind];
    box.textContent = "";
    if (!s.style) return;
    E.optionList(kind, s.style).forEach(function (o) {
      var g = el("div", { class: "optgroup" }, [el("div", { class: "group-label", text: o.label })]);
      var row = el("div", { class: "chips", role: "group", "aria-label": o.label });
      o.choices.forEach(function (c) {
        row.appendChild(el("button", { type: "button", class: "chip", "data-optkind": kind, "data-opt": o.key, "data-choice": c[0],
          "aria-pressed": String(E.optValue(s, kind, o.key) === c[0]), text: c[1] }));
      });
      g.appendChild(row); box.appendChild(g);
    });
    var defs = E.allowanceDefs(s.style).filter(function (d) { return E.itemAvailable(d, s.opts); });
    if (defs.length) {
      var eg = el("div", { class: "optgroup" }, [el("div", { class: "group-label", text: "Extra fabric for design details (optional)" })]);
      var er = el("div", { class: "chips", role: "group", "aria-label": "Extra fabric items" });
      defs.forEach(function (d) {
        var rng = d.low === d.high ? "+" + d.low.toFixed(2) : "+" + d.low.toFixed(2) + "\u2013" + d.high.toFixed(2);
        var blocked = (s.extras || []).some(function (k) {
          var o = defs.filter(function (x) { return x.key === k; })[0];
          return o && k !== d.key && ((o.excludes || []).indexOf(d.key) >= 0 || (d.excludes || []).indexOf(k) >= 0);
        });
        var b = el("button", { type: "button", class: "chip", "data-extkind": kind, "data-ext": d.key, "aria-pressed": String((s.extras || []).indexOf(d.key) >= 0),
          title: d.note || "", text: d.label + " (" + rng + " m)" });
        if (blocked) b.disabled = true;
        er.appendChild(b);
      });
      eg.appendChild(er);
      eg.appendChild(el("p", { class: "hint", text: "Tailor's rules of thumb, unverified. Length, sleeve, cut and kurta options are already part of the estimate, so they are not repeated here." }));
      box.appendChild(eg);
    }
  }

  function renderWidthChips(kind) {
    var row = $("#wrow-" + kind), s = state[kind];
    row.textContent = "";
    if (!s.style) return;
    var fabric = s.fabric || STY(kind, s.style).fabric;
    row.appendChild(el("span", { class: "group-label", text: "Fabric width" }));
    E.FABRICS[fabric].widths.forEach(function (w) {
      row.appendChild(el("button", { type: "button", class: "chip", "data-wkind": kind, "data-width": String(w), "aria-pressed": String(s.width === w), text: w + "″" }));
    });
    var isStd = s.width != null && stdWidth(fabric, s.width);
    var other = el("input", { class: "chip-other", id: "wo-" + kind, "data-widthother": kind, inputmode: "decimal", placeholder: "Other", "aria-label": "Other fabric width in inches" });
    other.value = s.width != null && !isStd ? String(s.width) : "";
    row.appendChild(other);
  }

  // ---------- state to form ----------
  function setVal(input, v) { if (document.activeElement !== input && input.value !== v) input.value = v; }
  function syncForm() {
    var u = state.unit, up = state.upper.style, lo = state.lower.style;
    $$(".seg [data-unit]").forEach(function (b) { b.setAttribute("aria-pressed", String(b.dataset.unit === u)); });
    ["upper", "lower"].forEach(function (k) {
      $$('.style-card[data-kind="' + k + '"]').forEach(function (b) { b.setAttribute("aria-pressed", String(state[k].style === b.dataset.style)); });
      $("#cloth-" + k).hidden = !state[k].style;
    });
    $("#card-upper").hidden = !up;
    $("#card-lower").hidden = !lo;
    $("#card-cloth").hidden = !up && !lo;
    $("#card-review").hidden = !up && !lo;
    $("#h-upper").textContent = up ? E.styleLabel("upper", up) + " measurements" : "Upper body";
    $("#h-lower").textContent = lo ? E.styleLabel("lower", lo) + " measurements" : "Bottom wear";
    $$(".inp .u").forEach(function (s) { s.textContent = u; });
    $$("input[data-key]").forEach(function (i) { setVal(i, getPath(i.dataset.key) == null ? "" : String(getPath(i.dataset.key))); });
    $$("#fit-chips .chip").forEach(function (b) { b.setAttribute("aria-pressed", String(state.fit === +b.dataset.fit)); });
    ["upper", "lower"].forEach(function (k) {
      var s = state[k];
      if (!s.style) return;
      var info = STY(k, s.style);
      var fabric = s.fabric || info.fabric;
      $("#ch-" + k).textContent = info.label + " style";
      $("#ll-" + k).textContent = info.label + " length";
      $$('#fabrics-' + k + ' .fabric').forEach(function (b) {
        b.setAttribute("aria-pressed", String(b.dataset.fabric === fabric));
        $("#rec-" + k + "-" + b.dataset.fabric).hidden = b.dataset.fabric !== info.fabric;
      });
      renderOptions(k);
      renderWidthChips(k);
      $("#in-len-" + k).closest(".field").hidden = s.useHeight;
      $("#hl-" + k).textContent = s.useHeight ? "Type the length instead" : "Estimate from my height";
    });
    $("#half-field").hidden = !(up === "shirt" && E.optValue(state.upper, "upper", "sleeve") === "half");
    $("#height-block").hidden = !((up && state.upper.useHeight) || (lo && state.lower.useHeight));
    $("#u-height").textContent = u;
    $("#in-height").placeholder = u === "cm" ? "e.g. 170" : "5'7\" or 67";
    $("#notice").hidden = !isExample;
  }

  // ---------- render analysis ----------
  function renderErrors(a) {
    $$("[data-errkey]").forEach(function (p) {
      var k = p.dataset.errkey, msg = a.errors[k];
      p.hidden = !msg; p.textContent = msg || "";
      var f = p.closest(".field");
      if (f) {
        f.classList.toggle("bad", !!msg);
        f.classList.toggle("empty", String(getPath(k) == null ? "" : getPath(k)).trim() === "");
      }
    });
    var he = $("#err-height");
    he.hidden = !a.errors.height; he.textContent = a.errors.height || "";
  }

  function renderEstLen(a) {
    ["upper", "lower"].forEach(function (k) {
      var box = $("#est-" + k);
      var on = state[k].useHeight && a.estimatedLength[k] != null && a.kinds.indexOf(k) >= 0;
      box.hidden = !on; box.textContent = "";
      if (on) {
        box.appendChild(el("span", { text: "Estimated length" }));
        box.appendChild(el("strong", { text: E.fmtLen(a.estimatedLength[k], state.unit) }));
      }
    });
  }

  function focusField(f) {
    var inp = document.querySelector('input[data-key="' + f + '"]');
    if (f === "upper.length" || f === "lower.length") inp = document.getElementById("in-len-" + f.split(".")[0]);
    if (inp) { inp.scrollIntoView({ block: "center", behavior: "smooth" }); inp.focus(); inp.select(); }
  }
  function applyOption(opt) {
    if (opt.patch) {
      var p = clone(opt.patch);
      if (p.unit && p.unit !== state.unit) state.unit = p.unit;
      delete p.unit;
      merge(state, p);
      isExample = false;
    }
    if (opt.focus) { focusField(opt.focus); return; }
    update(true);
  }

  function renderBubbles(a) {
    var box = $("#bubbles");
    box.textContent = "";
    var blocking = a.questions.filter(function (q) { return q.blocking; });
    var status = $("#a-status");
    var anyReady = a.kinds.some(function (k) { return a.ready[k]; });
    if (a.none) status.textContent = "Waiting for you to choose a garment";
    else if (!a.questions.length) status.textContent = anyReady ? "Everything looks good" : "Waiting for your measurements";
    else if (blocking.length) status.textContent = blocking.length === 1 ? "One question before I can estimate" : blocking.length + " questions before I can estimate";
    else status.textContent = "Please confirm a detail";

    var shown = a.questions.slice(0, 2);
    shown.forEach(function (q) {
      var b = el("div", { class: "bubble" });
      b.appendChild(el("span", { class: "tag" + (q.blocking ? "" : " soft"), text: q.blocking ? "Needed" : q.info ? "Heads up" : "Please check" }));
      b.appendChild(el("p", { text: q.text }));
      if (q.kind === "number") {
        var form = el("form", { class: "qform" }, [
          el("input", { id: "q-" + q.id, "aria-label": "Your height", placeholder: q.placeholder || "", autocomplete: "off" }),
          el("button", { type: "submit", text: "Use this" })
        ]);
        form.addEventListener("submit", function (ev) {
          ev.preventDefault();
          var v = $("input", form).value;
          if (isNaN(E.parseHeight(v, state.unit))) { showToast("Enter a height like 5'7\" or 67."); return; }
          state.height = v; isExample = false; update(true);
        });
        b.appendChild(form);
      } else {
        var chips = el("div", { class: "chips" });
        q.options.forEach(function (o) {
          var c = el("button", { type: "button", class: "chip", text: o.label });
          c.addEventListener("click", function () { applyOption(o); });
          chips.appendChild(c);
        });
        b.appendChild(chips);
      }
      box.appendChild(b);
    });
    if (a.questions.length > shown.length) box.appendChild(el("p", { class: "more", text: "+ " + (a.questions.length - shown.length) + " more after these" }));
    if (!a.questions.length) {
      box.appendChild(el("div", { class: "bubble" }, [
        el("span", { class: "tag", text: a.none ? "Start here" : "All set" }),
        el("p", { text: a.none ? "Choose a garment in step 1. I will then ask only for what I still need." : anyReady ? "I have everything I need. Review your details, then generate the estimate." : "Enter your measurements and I will ask only for what is missing." })
      ]));
    }
  }

  // ---------- review (step 5) ----------
  function optSummary(kind, s) {
    return E.optionList(kind, s.style).map(function (o) {
      var v = E.optValue(s, kind, o.key), lab = v;
      o.choices.forEach(function (c) { if (c[0] === v) lab = c[1]; });
      if (o.key === "sleeve" && v === "half" && s.halfLen) lab += " (" + s.halfLen + " " + state.unit + ")";
      return lab;
    });
  }
  function renderReview(a) {
    var box = $("#review-body");
    box.textContent = "";
    var allReady = a.kinds.length > 0 && a.kinds.every(function (k) { return a.ready[k]; });
    a.kinds.forEach(function (k) {
      var s = state[k], rec = a.inputs[k], F = E.FABRICS[s.fabric || STY(k, s.style).fabric];
      var blockEl = el("div", { class: "rv" }, [el("h3", { text: E.styleLabel(k, s.style) })]);
      var rows = [
        ["Style", optSummary(k, s).join(" · ") || "Standard"],
        ["Fabric", F.label + (rec && rec.fabric_width ? " · " + rec.fabric_width + "″ wide" : "")],
        ["Extra fabric items", (s.extras && s.extras.length) ? s.extras.map(function (k) { var d = E.allowanceDefs(s.style).filter(function (x) { return x.key === k; })[0]; return d ? d.label : k; }).join(", ") : "None"],
        ["Fit", state.fit == null ? "Not chosen" : E.FIT_NAMES[state.fit]],
        ["Length", rec && !isNaN(rec.length) ? E.fmtLen(rec.length, state.unit) + (s.useHeight ? " (from height)" : "") : "Missing"]
      ];
      E.MEASURE[k].forEach(function (f) {
        var v = E.parseNum(state.values[f]);
        rows.push([E.FIELDS[f].label, isNaN(v) ? "Missing" : E.fmtLen(E.toIn(v, state.unit), state.unit)]);
      });
      var dl = el("dl", { class: "rv-list" });
      rows.forEach(function (r) {
        var miss = r[1] === "Missing" || r[1] === "Not chosen";
        dl.appendChild(el("div", { class: miss ? "miss" : "" }, [el("dt", { text: r[0] }), el("dd", { text: r[1] })]));
      });
      blockEl.appendChild(dl);
      box.appendChild(blockEl);
    });
    if (a.assumptions.length) box.appendChild(el("div", { class: "assume" }, a.assumptions.map(function (t) { return el("span", { text: t }); })));
    var btn = $("#btn-generate");
    btn.disabled = !allReady;
    btn.textContent = state.generated ? "Update estimate" : "Generate estimate";
    $("#gen-why").textContent = allReady ? "" : a.none ? "Choose a garment first." : "Finish the items marked Missing and answer the assistant's questions.";
  }

  // ---------- results ----------
  function fmtM(x) { return (Math.round(x * 100) / 100).toFixed(2); }
  function tapeSvg(r) {
    var maxM = Math.max(3, Math.ceil((r.purchase + 0.4) * 2) / 2);
    var W = 560, H = 96, padL = 14, padR = 14;
    var sc = (W - padL - padR) / maxM;
    var s = svg("svg", { class: "tape", viewBox: "0 0 " + W + " " + H, role: "img", "aria-label": "Tape measure showing " + fmtM(r.purchase) + " meters to buy" });
    var y0 = 40, th = 36, endX = padL + r.purchase * sc;
    s.appendChild(svg("rect", { class: "t-ghost", x: padL, y: y0, width: maxM * sc, height: th, rx: 4 }));
    s.appendChild(svg("rect", { class: "t-body", x: padL, y: y0, width: r.purchase * sc, height: th, rx: 4 }));
    for (var cm = 0; cm <= maxM * 100; cm += 5) {
      var x = padL + cm / 100 * sc;
      var major = cm % 100 === 0, half = cm % 50 === 0, tenth = cm % 10 === 0;
      var len = major ? 20 : half ? 14 : tenth ? 9 : 5;
      var beyond = x > endX;
      s.appendChild(svg("line", { class: "t-line", x1: x, x2: x, y1: y0 + th, y2: y0 + th - len, "stroke-width": major ? 1.6 : 1, opacity: beyond ? 0.35 : 1 }));
      if (major) {
        var t = svg("text", { class: "t-num", x: x + 3, y: y0 + 13, opacity: beyond ? 0.45 : 1 });
        t.textContent = String(cm / 100);
        s.appendChild(t);
      }
    }
    s.appendChild(svg("line", { class: "t-cut", x1: endX, x2: endX, y1: 24, y2: y0 + th + 8 }));
    var fw = 62, fx = Math.min(Math.max(endX - fw / 2, 2), W - fw - 2);
    s.appendChild(svg("rect", { class: "t-flag", x: fx, y: 2, width: fw, height: 22, rx: 6 }));
    var ft = svg("text", { class: "t-flag-text", x: fx + fw / 2, y: 17, "text-anchor": "middle" });
    ft.textContent = fmtM(r.purchase) + " m";
    s.appendChild(ft);
    var ex = padL + r.estimate * sc;
    s.appendChild(svg("path", { class: "t-est", d: "M" + ex + " " + (y0 + th + 2) + " l-5 8 h10 z" }));
    var et = svg("text", { class: "t-est-text", x: Math.min(ex + 9, W - 100), y: y0 + th + 11 });
    et.textContent = "estimate: " + fmtM(r.estimate) + " m";
    s.appendChild(et);
    return s;
  }


  var DISCLAIMER = "This is an estimate, not a tailor's cutting plan. Design details such as pleats, pockets, waistband and patterned cloth that must be matched are not measured and can change the amount.";
  var STATUS_TEXT = (REF && REF.status_text) || "Preliminary estimate: requires validation against actual tailoring records.";
  function plus(x) { return "+" + fmtM(x) + " m"; }

  function resultCard(kind, a) {
    var v = a.inputs[kind], r = a.results[kind];
    var info = STY(kind, v.style), F = E.FABRICS[v.fabric];
    var card = el("section", { class: "res" });
    var details = optSummary(kind, state[kind]);
    card.appendChild(el("div", { class: "res-head" }, [
      el("h3", { text: info.label.toUpperCase() }),
      el("span", { text: details.concat([F.label + " \u00B7 " + v.fabric_width + "\u2033 wide", E.FIT_NAMES[state.fit] + " fit"]).join(" \u00B7 ") })
    ]));
    var hasLining = E.allowanceDefs(v.style).some(function (d) { return d.category === "lining"; });
    var cells = [
      el("div", {}, [el("span", { text: "Estimated base consumption" }), el("strong", { text: fmtM(r.estimate) + " m" })]),
      el("div", {}, [el("span", { text: "Design allowance" }), el("strong", { text: plus(r.design) })]),
      el("div", {}, [el("span", { text: "Pattern-matching allowance" }), el("strong", { text: plus(r.pattern) })])
    ];
    if (hasLining || r.lining > 0) cells.push(el("div", {}, [el("span", { text: "Lining consumption" }), el("strong", { text: plus(r.lining) })]));
    cells.push(el("div", {}, [el("span", { text: "Cutting contingency" }), el("strong", { text: plus(r.contingency) })]));
    cells.push(el("div", { class: "hi" }, [el("span", { text: "Recommended purchase" }), el("strong", { text: fmtM(r.purchase) + " m" })]));
    cells.push(el("div", {}, [el("span", { text: "Fabric width" }), el("strong", { text: v.fabric_width + "\u2033" })]));
    card.appendChild(el("div", { class: "kv" }, cells));
    card.appendChild(tapeSvg(r));

    var methodText = r.method === "chart" ? "Provisional tailor chart (" + r.chartMethod + ")" : "Machine-learning model (trained on simulated cutting data and the provisional charts)";
    var rows = [["Prediction method", methodText]];
    rows.push(["Reference chart value", r.chart != null ? fmtM(r.chart) + " m" + (r.chartRows.length ? " (rows: " + r.chartRows.join(", ") + ")" : "") : (E.chartLookup && STY(kind, v.style) && REF && REF.chart[v.style] ? "Not available for these inputs" : "No chart for this garment")]);
    var bl = r.baseline;
    rows.push(["Tailor baseline", bl != null ? fmtM(REF.baselines.garments[v.style].meters) + " m at 58\u2033" + (v.fabric_width !== 58 ? ", about " + fmtM(bl) + " m at " + v.fabric_width + "\u2033 (rough 58/width rule)" : "") : "None supplied for this garment"]);
    rows.push(["Model estimate", fmtM(r.model) + " m"]);
    rows.push(["Verification status", "Unverified. " + STATUS_TEXT]);
    var dl = el("dl", { class: "rv-list how" });
    rows.forEach(function (x) { dl.appendChild(el("div", {}, [el("dt", { text: x[0] }), el("dd", { text: x[1] })])); });
    card.appendChild(el("details", { class: "how-box" }, [el("summary", { text: "How this was calculated" }), dl]));
    var warns = r.warnings.slice();
    if (v.style === "indowestern" || v.style === "jodhpuri") warns.push("The chart scope (jacket only or jacket + trousers) is not confirmed. This value is treated as the jacket only; add a pant separately for trousers.");
    if (warns.length) card.appendChild(el("div", { class: "assume" }, warns.map(function (t) { return el("span", { text: t }); })));

    var opts = el("div", { class: "opts" }, [el("div", { class: "opts-title", text: "Other cloth you could buy (recommended purchase)" })]);
    E.FABRIC_ORDER.forEach(function (fab) {
      var row = el("div", { class: "opt-row" }, [el("span", { class: "fl", text: E.FABRICS[fab].label })]);
      r.byFabric[fab].forEach(function (o) {
        var on = fab === v.fabric && o.width === v.fabric_width;
        row.appendChild(el("button", { type: "button", class: "opt", "data-okind": kind, "data-ofabric": fab, "data-owidth": String(o.width), "aria-pressed": String(on) }, [
          el("span", { text: on ? "Selected \u00B7 " + o.width + "\u2033" : o.width + "\u2033 wide" }),
          el("strong", { text: fmtM(o.purchase) + " m" })
        ]));
      });
      opts.appendChild(row);
    });
    card.appendChild(opts);
    return card;
  }

  function renderResults(a) {
    var box = $("#results");
    box.textContent = "";
    if (!state.generated) return;
    var done = a.kinds.filter(function (k) { return a.ready[k]; });
    a.kinds.forEach(function (k) {
      if (a.ready[k]) { box.appendChild(resultCard(k, a)); return; }
      var miss = a.missing[k].filter(function (m) { return m !== "length" && m !== "width" && m !== "halfLen"; }).map(function (m) { return E.FIELDS[m].label.toLowerCase(); });
      var why = miss.length ? "Still needed: " + miss.join(", ") + "." :
        a.questions.some(function (q) { return q.blocking && (q.scope === k || q.scope === "all"); }) ? "Answer the question above to see this estimate." : "Fix the highlighted values to see this estimate.";
      box.appendChild(el("section", { class: "res pending" }, [el("h3", { text: E.styleLabel(k, state[k].style) }), el("p", { text: why })]));
    });
    if (done.length) {
      var t = a.totals;
      var list = el("div", { class: "list" });
      done.forEach(function (k) {
        var v = a.inputs[k], r = a.results[k];
        list.appendChild(el("div", { class: "list-row" }, [
          el("span", { text: E.styleLabel(k, v.style) }, [el("small", { text: E.FABRICS[v.fabric].label + " \u00B7 " + v.fabric_width + "\u2033 wide \u00B7 base " + fmtM(r.estimate) + " m + extras " + fmtM(r.design + r.pattern + r.lining + r.contingency) + " m" })]),
          el("span", { text: fmtM(r.purchase) + " m" })
        ]));
      });
      var tot = el("section", { class: "res total" }, [
        el("div", { class: "res-head" }, [el("h3", { text: "Shopping list" }), el("span", { text: done.length === 2 ? "Two separate cloths, so these are two purchases. Each garment is counted once." : "One cloth to buy." })]),
        list
      ]);
      if (done.length === 2) {
        tot.appendChild(el("div", { class: "kv" }, [
          el("div", {}, [el("span", { text: "TOTAL ESTIMATED CONSUMPTION" }), el("strong", { text: fmtM(t.estimate) + " m" })]),
          el("div", { class: "hi" }, [el("span", { text: "RECOMMENDED PURCHASE" }), el("strong", { text: fmtM(t.purchase) + " m" })])
        ]));
      }
      tot.appendChild(el("p", { class: "res-sub", text: STATUS_TEXT + " " + DISCLAIMER }));
      var cp = el("button", { type: "button", text: "Copy shopping list" });
      cp.addEventListener("click", function () { copySummary(a); });
      tot.appendChild(cp);
      box.appendChild(tot);
    }
  }

  function copySummary(a) {
    var lines = ["Fabric estimate (" + E.FIT_NAMES[state.fit].toLowerCase() + " fit)"];
    var est = 0, buy = 0, n = 0;
    a.kinds.forEach(function (k) {
      if (!a.ready[k]) return;
      var v = a.inputs[k], r = a.results[k];
      lines.push(E.styleLabel(k, v.style).toUpperCase() + " (" + optSummary(k, state[k]).join(", ") + ")");
      lines.push("  Estimated base consumption: " + fmtM(r.estimate) + " m");
      lines.push("  Design " + plus(r.design) + ", pattern matching " + plus(r.pattern) + ", lining " + plus(r.lining) + ", cutting contingency " + plus(r.contingency));
      lines.push("  Recommended purchase: " + fmtM(r.purchase) + " m of " + E.FABRICS[v.fabric].label.toLowerCase() + ", " + v.fabric_width + "″ wide");
      est += r.estimate; buy += r.purchase; n++;
    });
    if (n > 1) { lines.push("TOTAL ESTIMATED CONSUMPTION: " + fmtM(est) + " m"); lines.push("RECOMMENDED PURCHASE: " + fmtM(buy) + " m"); }
    lines.push(STATUS_TEXT); lines.push(DISCLAIMER);
    var text = lines.join("\n");
    function fallback() {
      var ta = el("textarea", { style: "position:fixed;opacity:0" });
      ta.value = text; document.body.appendChild(ta); ta.select();
      try { document.execCommand("copy"); showToast("Shopping list copied"); } catch (e) { showToast("Could not copy. Select the numbers by hand."); }
      ta.remove();
    }
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(text).then(function () { showToast("Shopping list copied"); }, fallback);
    else fallback();
  }

  var toastTimer;
  function showToast(t) {
    var n = $("#toast"); n.textContent = t; n.hidden = false;
    clearTimeout(toastTimer); toastTimer = setTimeout(function () { n.hidden = true; }, 2200);
  }

  // ---------- main update ----------
  function update(sync) {
    var a = E.computeAll(state, MODEL);
    if (sync) syncForm();
    renderErrors(a); renderEstLen(a); renderBubbles(a); renderReview(a); renderResults(a);
    save();
  }

  // ---------- choosing garments and fabric ----------
  function pickStyle(kind, style) {
    var s = state[kind];
    if (s.style === style) { s.style = null; s.opts = {}; s.extras = []; return; }
    s.style = style;
    s.opts = E.defaultOpts(kind, style); s.extras = [];
    s.halfLen = ""; s.halfLenAssumed = false;
    var rec = STY(kind, style).fabric;
    if (!s.fabric || !s.fabricManual) s.fabric = rec;
    if (s.width != null && !stdWidth(s.fabric, s.width) && !s.widthCustom) s.width = E.FABRICS[s.fabric].dflt;
    var info = STY(kind, style), len = E.parseNum(s.length);   // a length typed for another garment may not suit this one
    if (!isNaN(len)) {
      var inch = E.toIn(len, state.unit);
      if (inch < info.len[0] || inch > info.len[1]) s.length = "";
    }
  }
  function pickFabric(kind, fabric) {
    var s = state[kind];
    s.fabric = fabric; s.fabricManual = true;
    if (s.width == null || !stdWidth(fabric, s.width)) {
      if (s.width == null || !s.widthCustom) { s.width = E.FABRICS[fabric].dflt; s.widthAssumed = false; }
    }
  }

  // ---------- events ----------
  document.addEventListener("input", function (ev) {
    var t = ev.target;
    if (t.dataset && t.dataset.key) {
      setPath(t.dataset.key, t.value); isExample = false;
      if (t.dataset.key === "upper.halfLen") state.upper.halfLenAssumed = false;
      $("#notice").hidden = true;
      update(false);
      // the shared waist appears in both cards: keep the other copy in step
      $$('input[data-key="' + t.dataset.key + '"]').forEach(function (i) { if (i !== t) i.value = t.value; });
    } else if (t.dataset && t.dataset.widthother) {
      var k = t.dataset.widthother, v = E.parseNum(t.value);
      state[k].width = isNaN(v) ? null : v; state[k].widthAssumed = false; state[k].widthCustom = true; isExample = false;
      update(false);
      $$('[data-wkind="' + k + '"]').forEach(function (b) { b.setAttribute("aria-pressed", "false"); });
    }
  });
  document.addEventListener("click", function (ev) {
    var b = ev.target.closest("button");
    if (!b) return;
    if (b.dataset.unit) {
      if (b.dataset.unit === state.unit) return;
      var to = b.dataset.unit, from = state.unit;
      var f = to === "cm" ? E.CM : 1 / E.CM;
      var conv = function (v) { var n = E.parseNum(v); return isNaN(n) ? v : String(Math.round(n * f * (to === "cm" ? 1 : 10)) / (to === "cm" ? 1 : 10)); };
      Object.keys(state.values).forEach(function (k) { state.values[k] = conv(state.values[k]); });
      state.upper.length = conv(state.upper.length); state.lower.length = conv(state.lower.length); state.upper.halfLen = conv(state.upper.halfLen);
      var h = E.parseHeight(state.height, from);
      state.height = isNaN(h) ? state.height : String(to === "cm" ? Math.round(h * E.CM) : E.r1(h));
      state.unit = to; delete state.answers.unit_cm; delete state.answers.unit_in;
      update(true);
    } else if (b.classList.contains("style-card")) { pickStyle(b.dataset.kind, b.dataset.style); isExample = false; update(true); }
    else if (b.dataset.optkind) {
      var sk = state[b.dataset.optkind]; sk.opts[b.dataset.opt] = b.dataset.choice;
      sk.extras = E.cleanExtras(sk.style, sk.opts, sk.extras); isExample = false; update(true);
    } else if (b.dataset.extkind) {
      var se = state[b.dataset.extkind], key = b.dataset.ext, defs = E.allowanceDefs(se.style), d = defs.filter(function (x) { return x.key === key; })[0];
      se.extras = se.extras || [];
      if (se.extras.indexOf(key) >= 0) se.extras = se.extras.filter(function (k) { return k !== key; });
      else {
        se.extras = se.extras.filter(function (k) {
          var o = defs.filter(function (x) { return x.key === k; })[0];
          return !(d.group && o.group === d.group) && (d.excludes || []).indexOf(k) < 0 && (o.excludes || []).indexOf(key) < 0;
        });
        se.extras.push(key);
      }
      isExample = false; update(true);
    }
    else if (b.dataset.fit != null && b.closest("#fit-chips")) { state.fit = +b.dataset.fit; isExample = false; update(true); }
    else if (b.classList.contains("fabric")) { pickFabric(b.dataset.kind, b.dataset.fabric); isExample = false; update(true); }
    else if (b.dataset.wkind) {
      var k = b.dataset.wkind; state[k].width = +b.dataset.width; state[k].widthAssumed = false; state[k].widthCustom = false; isExample = false; update(true);
    } else if (b.classList.contains("opt")) {
      var ok = b.dataset.okind; state[ok].fabric = b.dataset.ofabric; state[ok].fabricManual = true;
      state[ok].width = +b.dataset.owidth; state[ok].widthAssumed = false; state[ok].widthCustom = false; isExample = false; update(true);
    } else if (b.dataset.heightlink) {
      var kk = b.dataset.heightlink; state[kk].useHeight = !state[kk].useHeight; isExample = false; update(true);
      if (state[kk].useHeight) { var hi = $("#in-height"); if (hi && !state.height) hi.focus(); }
    } else if (b.id === "btn-generate") { state.generated = true; update(true); var r = $("#results"); if (r.scrollIntoView) r.scrollIntoView({ block: "start", behavior: "smooth" }); }
  });
  $("#btn-example").addEventListener("click", function () { state = clone(EXAMPLE); isExample = true; update(true); });
  function clearAll() {
    var keep = { unit: state.unit, up: state.upper, lo: state.lower };
    state = { unit: keep.unit, fit: null, height: "", answers: {}, values: {}, generated: false,
      upper: mk("upper", keep.up.style, keep.up.fabric, "", null, keep.up.opts), lower: mk("lower", keep.lo.style, keep.lo.fabric, "", null, keep.lo.opts) };
    state.upper.fabricManual = keep.up.fabricManual; state.lower.fabricManual = keep.lo.fabricManual;
    isExample = false; update(true);
    var f = $("#in-upper-collar") || $("#in-lower-waist"); if (f && !f.closest("[hidden]")) f.focus();
  }
  $("#btn-clear").addEventListener("click", clearAll);
  $("#btn-clear-2").addEventListener("click", clearAll);

  // ---------- remember the last session (optional) ----------
  function save() {
    try { localStorage.setItem(STORE_KEY, JSON.stringify({ s: state, ex: isExample })); } catch (e) { /* storage blocked */ }
  }
  function load() {
    try {
      var raw = localStorage.getItem(STORE_KEY);
      if (!raw) return;
      var d = JSON.parse(raw);
      var ok = d && d.s && d.s.values && d.s.upper && d.s.lower && d.s.upper.opts && d.s.lower.opts &&
        (!d.s.upper.style || E.GARMENTS.upper.styles[d.s.upper.style]) && (!d.s.lower.style || E.GARMENTS.lower.styles[d.s.lower.style]);
      if (ok) { state = d.s; isExample = !!d.ex; }
    } catch (e) { /* ignore */ }
  }

  var problems = E.checkModel(MODEL);
  if (problems.length) {
    document.querySelector(".layout").hidden = true;
    var bad = el("div", { class: "notice" }, [el("span", { text: "The model file does not match this app, so no estimate is shown. " + problems.join(" ") })]);
    document.querySelector(".app").insertBefore(bad, document.querySelector(".layout"));
    return;
  }
  var mu = MODEL.upper.metrics, ml = MODEL.lower.metrics, st = MODEL.status;
  $("#status-banner").textContent = st.label + ".";
  $("#model-note").textContent = "Model version " + MODEL.version + ", trained " + MODEL.created_at.slice(0, 10) + " on simulated cutting data (" +
    MODEL.data.synthetic_orders.upper.toLocaleString() + " upper and " + MODEL.data.synthetic_orders.lower.toLocaleString() + " bottom-wear jobs) plus " + MODEL.data.real_records +
    " real records, plus rows from the provisional tailor charts you supplied (unverified). On held-out simulated jobs the average error is " + mu.test_synthetic.mae_cm.toFixed(0) + " cm for upper wear and " + ml.test_synthetic.mae_cm.toFixed(0) +
    " cm for bottom wear (simulated labels already contain about " + mu.noise_floor_cm.toFixed(0) + " cm of unavoidable noise). Accuracy on real garments is not yet measured. " + DISCLAIMER;

  load();
  update(true);
})();
