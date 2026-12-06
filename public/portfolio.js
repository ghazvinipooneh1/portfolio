"use strict";

document.documentElement.classList.add("js");

/* Local content loading. All page requests use this site's own files. */
async function loadJson(path) {
  const response = await fetch(path);
  if (!response.ok) throw new Error(`Unable to load ${path} (${response.status})`);
  return response.json();
}

/* Site copy and contact — restore text and links without adding layout wrappers. */
function fillCopy(siteCopy, caseStudies) {
  const casesById = new Map(caseStudies.map((caseStudy) => [caseStudy.id, caseStudy]));
  function value(key) {
    if (key.startsWith("case.")) {
      const [, id, property] = key.split(".");
      return casesById.get(id)[property];
    }
    return siteCopy[key];
  }

  document.title = siteCopy["metadata.pageTitle"];
  const comments = document.createTreeWalker(document.body, NodeFilter.SHOW_COMMENT);
  const bindings = [];
  while (comments.nextNode()) {
    const node = comments.currentNode;
    const binding = node.data.trim().match(/^COPY: (.+)$/);
    if (binding) bindings.push([node, binding[1]]);
  }
  for (const [node, key] of bindings) {
    node.replaceWith(document.createTextNode(value(key)));
  }

  for (const attribute of ["aria-label", "alt", "title", "href"]) {
    const binding = `data-copy-${attribute}`;
    for (const node of document.querySelectorAll(`[${binding}]`)) {
      node.setAttribute(attribute, value(node.getAttribute(binding)));
      node.removeAttribute(binding);
    }
  }
}

/* Case studies — fill each existing cover and fullscreen artwork slot. */
function renderCaseArt(caseStudies) {
  function fillImage(image, screen, sourceAttribute) {
    image.setAttribute(sourceAttribute, screen.image);
    image.width = screen.width;
    image.height = screen.height;
    image.loading = screen.loading;
    image.decoding = "async";
    image.alt = screen.alt;
    return image;
  }

  for (const caseStudy of caseStudies) {
    if (!caseStudy.dialogId) continue;
    const cover = document.querySelector(`[data-case-cover="${caseStudy.id}"]`);
    fillImage(cover, caseStudy.cover, "src");
    cover.removeAttribute("data-case-cover");
    const gallery = document.querySelector(`[data-case-artwork="${caseStudy.id}"]`);
    gallery.replaceChildren(
      ...caseStudy.screens.map((screen) => fillImage(document.createElement("img"), screen, "data-src")),
    );
    gallery.removeAttribute("data-case-artwork");
  }
}

async function startPortfolio() {
  const [P, X, content] = await Promise.all([
    loadJson("data/projects.json"),
    loadJson("data/experience.json"),
    loadJson("data/case-studies.json"),
  ]);
  const ui = content.interfaceCopy;
  fillCopy(content.siteCopy, content.caseStudies);
  renderCaseArt(content.caseStudies);

  const IMG = Object.fromEntries(
    P.flatMap((project) => Object.values(project.covers).map((cover) => [cover.key, cover.image])),
  );
  const SPEC = Object.fromEntries(
    P.flatMap((project) =>
      project.screens.flatMap((group) => group.views.map((view) => [view.key, view])),
    ),
  );

  var $ = function (s) {
      return document.querySelector(s);
    },
    hov = matchMedia("(hover:hover)").matches,
    rm = matchMedia("(prefers-reduced-motion:reduce)").matches;
  /* Hero — entrance typography */
  document.querySelectorAll(".hero h1").forEach(function (h) {
    var n = 0,
      t = h.textContent;
    h.setAttribute("aria-label", t);
    h.innerHTML = t
      .split(" ")
      .map(function (w) {
        return (
          '<span aria-hidden="true" style="display:inline-block;white-space:nowrap">' +
          [].map
            .call(w, function (c) {
              return '<span class="ch" style="--d:' + n++ + '">' + c + "</span>";
            })
            .join("") +
          "</span>"
        );
      })
      .join(" ");
  });
  /* Project mockup markup */
  function frame(key) {
    var screen = SPEC[key],
      kind = screen.device === "win" ? "mon" : screen.device;
    var rail = screen.sidebar;
    var header = screen.header
      ? '<img class="screen-header" src="' + screen.header + '" alt="" decoding="async">'
      : "";
    var navigation = rail
      ? '<div class="screen-nav"><img src="' + rail.path + '" alt="" decoding="async"></div>'
      : "";
    var expand =
      '<button class="preview-zoom-trigger" type="button" aria-haspopup="dialog" aria-controls="mockup-viewer" aria-label="' +
      ui.expandMockup +
      '" title="' +
      ui.expandMockup +
      '"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 4H4v5m11-5h5v5M4 15v5h5m11-5v5h-5"/></svg></button>';
    var layout = rail ? " nav-" + rail.side : "";
    var insets =
      "--header-ratio:" +
      (screen.headerRatio || 0) +
      (rail ? ";--nav-width:" + rail.ratio * 100 + "%;--nav-surface:" + rail.background : "");
    return (
      '<div class="device-frame ' +
      kind +
      '"><div class="scr' +
      layout +
      '" style="' +
      insets +
      '">' +
      header +
      navigation +
      '<div class="sw" tabindex="0" role="region" aria-label="' +
      ui.scrollableDesign +
      '"><div class="in"' +
      (screen.alternate ? " data-alt" : "") +
      '><img src="' +
      screen.image +
      '" alt="' +
      ui.designScreen +
      '" decoding="async">' +
      (screen.alternate
        ? '<img src="' + screen.alternate + '" alt="' + ui.alternateDesign + '" decoding="async">'
        : "") +
      "</div></div></div>" +
      expand +
      "</div>"
    );
  }
  /* Projects grid — cards, filters and motion */
  var G = $("#grid"),
    cols = ["#7b5cff", "#2f6bff", "#ff6fb1", "#ffc46b", "#5fe3b4"],
    mode = "c",
    sel = ui.all,
    OV = $("#ov"),
    PI = $("#pi"),
    last,
    scrollCleanup = [],
    tick;
  G.innerHTML = P.map(function (p, i) {
    var h = !!p.screens,
      tg =
        '<div class="tg"><span>' +
        p.company +
        "</span>" +
        p.tags
          .map(function (k) {
            return "<span>" + k + "</span>";
          })
          .join("") +
        "</div>";
    return (
      '<article class="pc' +
      (h ? " has" : "") +
      '" data-i="' +
      i +
      '" style="--n:' +
      i +
      ";--a:" +
      cols[i % 5] +
      ";--b:" +
      cols[(i + 2) % 5] +
      '" data-c="' +
      p.company +
      '" data-k="' +
      p.tags.join("|") +
      '"' +
      (h ? ' tabindex="0" role="button" aria-label="' + ui.openProject + p.title + '"' : "") +
      ">" +
      (h
        ? '<div class="cv">' +
          (p.covers.desktop?.key ? '<img data-k="' + p.covers.desktop?.key + '" alt="">' : "") +
          (p.covers.mobile?.key
            ? '<img class="m' +
              (p.covers.desktop?.key ? "" : " solo") +
              '" data-k="' +
              p.covers.mobile?.key +
              '" alt="">'
            : "") +
          '</div><div class="tx"><span class="st">' +
          p.status +
          "</span><h3>" +
          p.title +
          "</h3><p>" +
          p.description +
          "</p>" +
          tg +
          '<span class="go">' +
          ui.viewScreens +
          " <b>" +
          ui.viewScreensArrow +
          "</b></span></div>"
        : '<div class="th"></div><h3>' +
          p.title +
          "</h3><p>" +
          p.description +
          "</p>" +
          tg +
          '<span class="soon2">' +
          ui.screensComingSoon +
          "</span>") +
      "</article>"
    );
  }).join("");
  [].forEach.call(G.querySelectorAll("img[data-k]"), function (i) {
    i.decoding = "async";
    i.loading = "lazy";
    i.src = IMG[i.dataset.k];
  });
  function ok(c) {
    return (
      sel === ui.all || (mode === "c" ? c.dataset.c === sel : c.dataset.k.split("|").indexOf(sel) > -1)
    );
  }
  function filt() {
    var cs = [].slice.call(G.children),
      old = new Map();
    cs.forEach(function (c) {
      if (!c.hidden) old.set(c, c.getBoundingClientRect());
    });
    cs.forEach(function (c) {
      if (!c.hidden && !ok(c)) c.classList.add("off");
    });
    setTimeout(
      function () {
        cs.forEach(function (c) {
          var on = ok(c);
          if (on && c.hidden) {
            c.hidden = false;
            c.classList.add("off");
            requestAnimationFrame(function () {
              requestAnimationFrame(function () {
                c.classList.remove("off");
              });
            });
          }
          if (!on) c.hidden = true;
        });
        cs.forEach(function (c) {
          var o = old.get(c);
          if (!o || c.hidden) return;
          var n = c.getBoundingClientRect(),
            dx = o.left - n.left,
            dy = o.top - n.top;
          if (dx || dy)
            c.animate([{ translate: dx + "px " + dy + "px" }, { translate: "0 0" }], {
              duration: 650,
              easing: "cubic-bezier(.2,.9,.2,1)",
            });
        });
      },
      rm ? 0 : 280,
    );
  }
  function cnt(v) {
    return P.filter(function (p) {
      return v === ui.all || (mode === "c" ? p.company === v : p.tags.indexOf(v) > -1);
    }).length;
  }
  function countUp(root) {
    [].forEach.call(root.querySelectorAll("em"), function (e) {
      var n = +e.dataset.n,
        s = performance.now();
      (function f(t) {
        var q = Math.min(1, (t - s) / 800);
        e.textContent = Math.round(n * (1 - Math.pow(1 - q, 3)));
        if (q < 1) requestAnimationFrame(f);
      })(s);
    });
  }
  function chips() {
    var l = [ui.all];
    P.forEach(function (p) {
      (mode === "c" ? [p.company] : p.tags).forEach(function (v) {
        if (l.indexOf(v) < 0) l.push(v);
      });
    });
    $("#chips").innerHTML = l
      .map(function (v, i) {
        return (
          '<button data-v="' +
          v +
          '" style="--n:' +
          i +
          '" class="' +
          (v === sel ? "on" : "") +
          '">' +
          v +
          ' <em data-n="' +
          cnt(v) +
          '">' +
          (rm ? cnt(v) : 0) +
          "</em></button>"
        );
      })
      .join("");
    if (!rm) countUp($("#chips"));
  }
  $("#chips").addEventListener("click", function (e) {
    var b = e.target.closest("button");
    if (!b) return;
    sel = b.dataset.v;
    [].forEach.call(this.children, function (x) {
      x.classList.toggle("on", x === b);
    });
    filt();
  });
  function thumb() {
    var b = $("#seg .on"),
      i = $("#seg i");
    i.style.left = b.offsetLeft + "px";
    i.style.width = b.offsetWidth + "px";
  }
  $("#seg").addEventListener("click", function (e) {
    var b = e.target.closest("button");
    if (!b || b.classList.contains("on")) return;
    [].forEach.call(this.querySelectorAll("button"), function (x) {
      x.classList.toggle("on", x === b);
    });
    mode = b.dataset.g;
    sel = ui.all;
    thumb();
    chips();
    filt();
  });
  chips();
  thumb();
  addEventListener("resize", thumb);
  if (document.fonts) document.fonts.ready.then(thumb);
  G.addEventListener("pointermove", function (e) {
    if (!hov || rm) return;
    var c = e.target.closest(".pc");
    if (!c) return;
    var r = c.getBoundingClientRect(),
      x = (e.clientX - r.left) / r.width - 0.5,
      y = (e.clientY - r.top) / r.height - 0.5;
    c.style.transform = "perspective(900px) rotateY(" + x * 7 + "deg) rotateX(" + -y * 7 + "deg)";
    c.style.setProperty("--mx", (x + 0.5) * 100 + "%");
    c.style.setProperty("--my", (y + 0.5) * 100 + "%");
  });
  G.addEventListener("pointerout", function (e) {
    var c = e.target.closest(".pc");
    if (c) c.style.transform = "";
  });
  /* Project panel — scroll, device pickers and focus */
  function stop(container) {
    scrollCleanup = scrollCleanup.filter(function (entry) {
      if (container && !container.contains(entry.screen)) return true;
      entry.dispose();
      return false;
    });
    if (!container) clearInterval(tick);
  }
  function run(container) {
    if (rm) return;
    container.querySelectorAll(".sw").forEach(function (screen) {
      var visible = false,
        position = 0,
        direction = 1,
        previous = 0,
        pausedUntil = 0,
        request;
      var controller = new AbortController();
      var observer = new IntersectionObserver(
        function (entries) {
          visible = entries[0].isIntersecting;
        },
        { root: PI },
      );
      observer.observe(screen);
      function pause() {
        pausedUntil = performance.now() + 3500;
      }
      ["wheel", "pointerdown", "touchstart", "touchmove", "keydown"].forEach(function (event) {
        screen.addEventListener(event, pause, { passive: true, signal: controller.signal });
      });
      function advance(now) {
        var elapsed = previous ? Math.min(now - previous, 40) : 0;
        previous = now;
        var end = screen.scrollHeight - screen.clientHeight;
        if (!visible || document.hidden || mockupViewer.open || now < pausedUntil || end < 2) {
          position = screen.scrollTop;
        } else {
          position += direction * elapsed * 0.027;
          if (position >= end) {
            position = end;
            direction = -1;
            pausedUntil = now + 900;
          } else if (position <= 0) {
            position = 0;
            direction = 1;
            pausedUntil = now + 900;
          }
          screen.scrollTop = position;
        }
        request = requestAnimationFrame(advance);
      }
      request = requestAnimationFrame(advance);
      scrollCleanup.push({
        screen: screen,
        dispose: function () {
          cancelAnimationFrame(request);
          observer.disconnect();
          controller.abort();
        },
      });
    });
    if (container === PI)
      tick = setInterval(function () {
        PI.querySelectorAll(".in[data-alt]").forEach(function (screen) {
          screen.classList.toggle("alt");
        });
      }, 3800);
  }
  function deviceGallery(p) {
    var desktop = [],
      mobile = [];
    p.screens.forEach(function (set) {
      set.views.forEach(function (view) {
        var key = view.key;
        var options = SPEC[key].device === "ph" ? mobile : desktop;
        var label =
          set.views.length > 1
            ? set.title +
              (set.views.filter(function (item) {
                return item.device === view.device;
              }).length > 1
                ? " · " + (set.views.indexOf(view) + 1)
                : "")
            : set.title;
        options.push({ key: key, label: label });
      });
    });
    var columns = [];
    if (desktop.length) columns.push(deviceColumn(ui.desktop, desktop, p.covers.desktop?.key));
    if (mobile.length) columns.push(deviceColumn(ui.mobile, mobile, p.covers.mobile?.key));
    return (
      '<div class="device-gallery' +
      (columns.length === 1 ? " single-device" : "") +
      '">' +
      columns.join("") +
      "</div>"
    );
  }
  function deviceColumn(name, options, preferred) {
    var selected =
      options.find(function (option) {
        return option.key === preferred || SPEC[option.key].coverKey === preferred;
      }) || options[0];
    var id = "design-" + name.toLowerCase();
    var picker =
      options.length > 1
        ? '<label for="' +
          id +
          '">' +
          name +
          '</label><div class="screen-picker-action">' +
          '<span class="screen-picker-label" aria-hidden="true"><i></i><span>' +
          ui.browse +
          '<span class="screen-picker-word">' +
          ui.screens +
          "</span></span><b>" +
          options.length +
          "</b></span>" +
          '<span class="screen-picker-current" aria-hidden="true">' +
          selected.label +
          "</span>" +
          '<select id="' +
          id +
          '" data-design aria-label="' +
          ui.browse +
          name.toLowerCase() +
          " " +
          ui.screens +
          '">' +
          options
            .map(function (option) {
              return (
                '<option value="' +
                option.key +
                '"' +
                (option === selected ? " selected" : "") +
                ">" +
                option.label +
                "</option>"
              );
            })
            .join("") +
          "</select></div>"
        : "<strong>" + name + '</strong><span class="device-design-name">' + selected.label + "</span>";
    return (
      '<section aria-label="' +
      name +
      ui.designsSuffix +
      '"><div class="device-preview">' +
      frame(selected.key) +
      '</div><div class="device-picker">' +
      picker +
      "</div></section>"
    );
  }
  PI.addEventListener("change", function (e) {
    if (!e.target.matches("[data-design]")) return;
    var selected = e.target.selectedOptions[0];
    e.target.parentNode.querySelector(".screen-picker-current").textContent = selected.textContent;
    var preview = e.target.closest("section").querySelector(".device-preview");
    stop(preview);
    preview.innerHTML = frame(e.target.value);
    run(preview);
  });
  function openP(i) {
    var p = P[i];
    last = document.activeElement;
    PI.innerHTML =
      '<span class="st" style="--n:0">' +
      p.status +
      '</span><h3 style="--n:1">' +
      p.title +
      '</h3><p class="meta" style="--n:2">' +
      p.metadata +
      '</p><div class="lead" style="--n:3">' +
      p.paragraphs
        .map(function (x) {
          return "<p>" + x + "</p>";
        })
        .join("") +
      '</div><div class="tg" style="--n:4">' +
      p.tags
        .map(function (k) {
          return "<span>" + k + "</span>";
        })
        .join("") +
      '</div><div class="sets" style="--n:5">' +
      deviceGallery(p) +
      "</div>";
    OV.classList.add("on");
    document.body.style.overflow = "hidden";
    PI.scrollTop = 0;
    $(".x").focus();
    run(PI);
  }
  /* Project panel — fullscreen mockup zoom */
  var mockupViewer = $("#mockup-viewer");
  var mockupStage = $(".mockup-zoom-stage");
  var mockupCanvas = $(".mockup-zoom-scroll");
  var mockupScale = $(".mockup-zoom-scale");
  var mockupOrigin, previewPress;

  PI.addEventListener("pointerdown", function (event) {
    var frame = event.target.closest(".device-frame");
    previewPress = frame
      ? { frame: frame, x: event.clientX, y: event.clientY, top: frame.querySelector(".sw").scrollTop }
      : null;
  });
  PI.addEventListener("click", function (event) {
    var frame = event.target.closest(".device-frame");
    if (!frame) return;
    var button = event.target.closest(".preview-zoom-trigger");
    var press = previewPress;
    previewPress = null;
    if (
      !button &&
      (!press ||
        press.frame !== frame ||
        Math.hypot(event.clientX - press.x, event.clientY - press.y) > 7 ||
        Math.abs(frame.querySelector(".sw").scrollTop - press.top) > 7)
    )
      return;
    mockupOrigin = frame.querySelector(".preview-zoom-trigger");
    var enlarged = frame.cloneNode(true);
    enlarged.querySelector(".preview-zoom-trigger").remove();
    mockupStage.classList.toggle("mobile-mockup", frame.classList.contains("ph"));
    mockupStage.replaceChildren(enlarged);
    mockupViewer.showModal();
    mockupCanvas.scrollTo(0, 0);
    var originalScroll = frame.querySelector(".sw");
    var enlargedScroll = enlarged.querySelector(".sw");
    enlargedScroll.scrollTop =
      (originalScroll.scrollTop * enlargedScroll.clientWidth) / originalScroll.clientWidth;
  });
  mockupScale.addEventListener("click", function () {
    var scroll = mockupStage.querySelector(".sw");
    var width = scroll.clientWidth;
    var top = scroll.scrollTop;
    var zoomed = mockupViewer.classList.toggle("zoomed");
    mockupScale.textContent = zoomed ? ui.zoomOutSymbol : ui.zoomInSymbol;
    mockupScale.setAttribute("aria-label", zoomed ? ui.zoomOut : ui.zoomIn);
    mockupScale.setAttribute("aria-pressed", zoomed);
    scroll.scrollTop = (top * scroll.clientWidth) / width;
    mockupCanvas.scrollLeft = (mockupCanvas.scrollWidth - mockupCanvas.clientWidth) / 2;
  });
  $(".mockup-zoom-close").addEventListener("click", function () {
    mockupViewer.close();
  });
  mockupViewer.addEventListener("close", function () {
    mockupViewer.classList.remove("zoomed");
    mockupScale.textContent = ui.zoomInSymbol;
    mockupScale.setAttribute("aria-label", ui.zoomIn);
    mockupScale.setAttribute("aria-pressed", "false");
    mockupStage.replaceChildren();
    if (mockupOrigin) mockupOrigin.focus({ preventScroll: true });
  });
  function closeP() {
    OV.classList.remove("on");
    document.body.style.overflow = "";
    stop();
    if (last) last.focus();
  }
  OV.addEventListener("click", function (e) {
    if (e.target === OV || e.target.closest(".x")) closeP();
  });
  addEventListener("keydown", function (e) {
    if (mockupViewer.open || !OV.classList.contains("on")) return;
    if (e.key === "Escape") closeP();
    if (e.key === "Tab") {
      var controls = Array.from(
        OV.querySelectorAll(".x, .device-gallery .sw, .preview-zoom-trigger, .device-picker select"),
      );
      var index = controls.indexOf(document.activeElement);
      var next =
        index === -1
          ? e.shiftKey
            ? controls.length - 1
            : 0
          : (index + (e.shiftKey ? -1 : 1) + controls.length) % controls.length;
      e.preventDefault();
      controls[next].focus();
    }
  });
  G.addEventListener("click", function (e) {
    var c = e.target.closest(".pc.has");
    if (c) openP(+c.dataset.i);
  });
  /* Case-study dialogs — lazy artwork, zoom and focus */
  document.querySelectorAll(".case-trigger").forEach(function (caseTrigger) {
    var caseViewer = document.getElementById(caseTrigger.getAttribute("aria-controls"));
    var caseScroll = caseViewer.querySelector(".case-viewer-scroll");
    var caseZoom = caseViewer.querySelector(".case-zoom");
    caseTrigger.addEventListener("click", function () {
      caseViewer.querySelectorAll("img[data-src]").forEach(function (image) {
        image.src = image.dataset.src;
        image.removeAttribute("data-src");
      });
      caseViewer.showModal();
      document.body.style.overflow = "hidden";
      caseScroll.scrollTo(0, 0);
    });
    caseZoom.addEventListener("click", function () {
      var artwork = caseViewer.querySelector(".case-artwork");
      var previousWidth = artwork.offsetWidth;
      var vertical = caseScroll.scrollTop;
      var horizontal = caseScroll.scrollLeft + caseScroll.clientWidth / 2;
      var zoomed = caseViewer.classList.toggle("zoomed");
      caseZoom.setAttribute("aria-pressed", zoomed);
      caseZoom.setAttribute("aria-label", zoomed ? ui.zoomOut : ui.zoomIn);
      caseZoom.textContent = zoomed ? ui.zoomOutSymbol : ui.zoomInSymbol;
      var scale = artwork.offsetWidth / previousWidth;
      caseScroll.scrollTo(
        Math.max(0, horizontal * scale - caseScroll.clientWidth / 2),
        vertical * scale,
      );
    });
    caseViewer.querySelector(".case-close").addEventListener("click", function () {
      caseViewer.close();
    });
    caseViewer.addEventListener("close", function () {
      document.body.style.overflow = "";
      caseViewer.classList.remove("zoomed");
      caseZoom.setAttribute("aria-pressed", "false");
      caseZoom.setAttribute("aria-label", ui.zoomIn);
      caseZoom.textContent = ui.zoomInSymbol;
      caseTrigger.focus({ preventScroll: true });
    });
  });
  G.addEventListener("keydown", function (e) {
    if ((e.key === "Enter" || e.key === " ") && e.target.classList.contains("has")) {
      e.preventDefault();
      openP(+e.target.dataset.i);
    }
  });
  /* Experience — timeline accordion */
  $("#tl").insertAdjacentHTML(
    "beforeend",
    X.map(function (x, i) {
      return (
        '<div class="xp"><button aria-expanded="false"><div><b>' +
        x.dates +
        '</b><span class="mt">' +
        x.duration +
        "</span></div><div><h3>" +
        x.role +
        " · " +
        x.company +
        '</h3><span class="mt">' +
        x.location +
        '</span></div><span class="pl" aria-hidden="true">' +
        ui.expandExperienceSymbol +
        '</span></button><div class="xb"><div>' +
        (x.description ? "<p>" + x.description + "</p>" : "") +
        x.groups
          .map(function (g) {
            return (
              (g.title ? "<h5>" + g.title + "</h5>" : "") +
              "<ul>" +
              g.items
                .map(function (b) {
                  return "<li>" + b + "</li>";
                })
                .join("") +
              "</ul>"
            );
          })
          .join("") +
        "</div></div></div>"
      );
    }).join(""),
  );
  $("#tl").addEventListener("click", function (e) {
    var b = e.target.closest(".xp>button");
    if (!b) return;
    var o = b.parentNode.classList.toggle("open");
    b.setAttribute("aria-expanded", o);
  });
  /* Shared reveal animations */
  var io = new IntersectionObserver(
    function (es) {
      es.forEach(function (x) {
        if (x.isIntersecting) {
          x.target.classList.add(x.target.id === "grid" ? "go" : "in");
          io.unobserve(x.target);
        }
      });
    },
    { threshold: 0.3 },
  );
  document.querySelectorAll(".t,#grid").forEach(function (el) {
    io.observe(el);
  });
  /* Hero — continuous skills ticker */
  var rail = $(".rail"),
    railTrack = $(".rail-track"),
    railGroup = $(".rail-group"),
    railSet = $(".rail-set");
  function fillRail() {
    var setWidth = railSet.getBoundingClientRect().width;
    if (!setWidth) return;
    var copies = Math.max(1, Math.ceil(rail.clientWidth / setWidth));
    if (
      railGroup.children.length === copies &&
      railTrack.children.length === 2 &&
      railTrack.lastElementChild.getBoundingClientRect().width ===
        railGroup.getBoundingClientRect().width
    ) {
      railTrack.style.setProperty("--rail-duration", (setWidth * copies) / 50 + "s");
      return;
    }
    railGroup.replaceChildren(railSet);
    for (var i = 1; i < copies; i++) railGroup.append(railSet.cloneNode(true));
    railTrack.replaceChildren(railGroup, railGroup.cloneNode(true));
    railTrack.style.setProperty("--rail-duration", (setWidth * copies) / 50 + "s");
  }
  fillRail();
  var railObserver = new ResizeObserver(fillRail);
  railObserver.observe(rail);
  railObserver.observe(railSet);
  /* Hero and experience — parallax and timeline progress */
  var gl = $("#glow"),
    av = $(".av"),
    orbs = [].slice.call(document.querySelectorAll(".orb")),
    mx = innerWidth / 2,
    my = innerHeight / 2,
    gx = mx,
    gy = my,
    px = 0,
    py = 0,
    tp = 0;
  addEventListener("pointermove", function (e) {
    mx = e.clientX;
    my = e.clientY;
  });
  document.querySelectorAll(".pill").forEach(function (b) {
    if (!hov || rm) return;
    b.style.transition = "translate .35s cubic-bezier(.2,.9,.2,1)";
    b.addEventListener("pointermove", function (e) {
      var r = b.getBoundingClientRect();
      b.style.translate =
        (e.clientX - r.left - r.width / 2) * 0.25 +
        "px " +
        (e.clientY - r.top - r.height / 2) * 0.35 +
        "px";
    });
    b.addEventListener("pointerleave", function () {
      b.style.translate = "";
    });
  });
  (function loop() {
    if (hov && !rm) {
      gx += (mx - gx) * 0.12;
      gy += (my - gy) * 0.12;
      gl.style.transform = "translate(" + gx + "px," + gy + "px)";
      px += (mx / innerWidth - 0.5 - px) * 0.06;
      py += (my / innerHeight - 0.5 - py) * 0.06;
      av.style.transform = "translate3d(" + px * -26 + "px," + py * -16 + "px,0)";
      orbs.forEach(function (o, i) {
        o.style.translate = px * (i % 2 ? 44 : -44) + "px " + py * (i < 2 ? 32 : -32) + "px";
      });
    }
    var tl = $("#tl"),
      r = tl.getBoundingClientRect(),
      p = Math.min(1, Math.max(0, (innerHeight * 0.65 - r.top) / r.height));
    tp += (p - tp) * 0.1;
    tl.firstChild.style.height = tp * 100 + "%";
    requestAnimationFrame(loop);
  })();
  /* Header — navigation scroll spy */
  (function () {
    var hd = $("#hd"),
      nv = hd.querySelector(".nv"),
      ind = nv.querySelector(".ind"),
      ls = [].slice.call(nv.querySelectorAll("a")),
      ids = ls.map(function (a) {
        return a.getAttribute("href").slice(1);
      }),
      cur = null,
      tk = false;
    function mv(a) {
      if (!a) {
        ind.style.opacity = 0;
        return;
      }
      ind.style.opacity = 1;
      ind.style.left = a.offsetLeft + "px";
      ind.style.width = a.offsetWidth + "px";
    }
    function spy() {
      tk = false;
      var y = innerHeight * 0.4,
        f = null;
      ids.forEach(function (id, i) {
        var s = document.getElementById(id);
        if (s && s.getBoundingClientRect().top <= y) f = i;
      });
      var a = f === null ? null : ls[f];
      if (a !== cur) {
        cur = a;
        ls.forEach(function (x) {
          x.classList.toggle("on", x === a);
        });
        mv(a);
      }
    }
    addEventListener(
      "scroll",
      function () {
        if (!tk) {
          tk = true;
          requestAnimationFrame(spy);
        }
      },
      { passive: true },
    );
    addEventListener("resize", function () {
      mv(cur);
    });
    spy();
    ls.forEach(function (a) {
      a.addEventListener("pointerenter", function () {
        mv(a);
      });
    });
    nv.addEventListener("pointerleave", function () {
      mv(cur);
    });
    if (document.fonts)
      document.fonts.ready.then(function () {
        mv(cur);
      });
  })();
}

startPortfolio();
