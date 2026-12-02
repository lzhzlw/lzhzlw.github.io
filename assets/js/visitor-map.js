(() => {
  "use strict";
  const configUrl = "/assets/data/visitor-config.json";
  const snapshot = "https://raw.githubusercontent.com/lzhzlw/lzhzlw.github.io/main/assets/data/visitors.json";
  const localSnapshot = "/assets/data/visitors.json";
  const loadJson = async url => {
    const r = await fetch(url, {cache:"no-cache", credentials:"omit"});
    if (!r.ok) throw Error("HTTP " + r.status);
    return r.json();
  };
  const config = loadJson(configUrl).catch(() => ({}));
  config.then(c => {
    if (navigator.globalPrivacyControl || navigator.doNotTrack === "1" || window.doNotTrack === "1") return;
    if (!/^https:\/\/[a-z0-9-]+\.[a-z0-9-]+\.workers\.dev\/?$/i.test(c.worker_url || "")) return;
    fetch(c.worker_url.replace(/\/$/, "") + "/collect", {
      method:"POST", body:"view", headers:{"Content-Type":"text/plain"},
      credentials:"omit", keepalive:true
    }).catch(() => {});
  });
  const container = document.getElementById("visitor-map");
  if (!container) return;
  const status = document.getElementById("visitor-map-status");
  const chartScript = "https://cdn.jsdelivr.net/npm/echarts@5.6.0/dist/echarts.min.js";
  const geoUrl = "https://cdn.jsdelivr.net/npm/echarts@4.9.0/map/json/world.json";
  const loadScript = url => new Promise((resolve, reject) => {
    const s = document.createElement("script");
    s.src = url; s.onload = resolve; s.onerror = reject;
    document.head.appendChild(s);
  });
  async function render() {
    const c = await config;
    let data = await loadJson(snapshot).catch(() => loadJson(localSnapshot));
    let liveAvailable = false;
    // Use the last archived snapshot when the live endpoint is unavailable.
    if (c.worker_url && /^https:\/\/[a-z0-9-]+\.[a-z0-9-]+\.workers\.dev\/?$/i.test(c.worker_url)) {
      try {
        const live = await loadJson(c.worker_url.replace(/\/$/, "") + "/stats");
        if (live.version === 1 && Number.isInteger(live.total) && Array.isArray(live.countries) && Array.isArray(live.points) && live.total >= data.total) {
          data = live; liveAvailable = true;
        }
      } catch (_) {}
    }
    const countries = data.countries.filter(r => r.country !== "ZZ" && r.country !== "XX" && r.country !== "T1");
    status.textContent = c.worker_url ? data.total.toLocaleString() + " page views · " +
      countries.length + " countries/regions" + (liveAvailable ? "" : " · archived data (live service unavailable)") : "Visitor map awaiting activation.";
    const [geo] = await Promise.all([loadJson(geoUrl), window.echarts ? Promise.resolve() : loadScript(chartScript)]);
    echarts.registerMap("visitor-world", geo);
    const chart = echarts.init(container);
    chart.setOption({
      animation: false,
      tooltip: {trigger:"item", formatter:p => p.seriesType === "scatter" ?
        p.value[2].toLocaleString() + " page views (approximate area)" : ""},
      geo: {map:"visitor-world", roam:false, silent:true, boundingCoords:[[-180,85],[180,-60]],
        left:"2%", right:"2%", top:"4%", bottom:"4%",
        itemStyle:{areaColor:"#edf0f2", borderColor:"#fff", borderWidth:0.6}},
      series:[{name:"Page views", type:"scatter", coordinateSystem:"geo",
        data:data.points.map(p => [p.lon,p.lat,p.views]),
        symbolSize:v => Math.min(27, 4 + Math.sqrt(v[2])*2),
        itemStyle:{color:"#ce5137", opacity:0.78}}]
    });
    if (window.ResizeObserver) new ResizeObserver(() => chart.resize()).observe(container);
    else window.addEventListener("resize", () => chart.resize());
  }
  render().catch(() => {
    container.textContent = "Map temporarily unavailable.";
    if (status.textContent === "Loading visitor statistics…") status.textContent = "Visitor statistics temporarily unavailable.";
  });
})();
