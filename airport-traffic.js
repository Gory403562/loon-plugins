// 机场流量查询 by Cameron
// 读取订阅响应头 Subscription-Userinfo，汇总已用/剩余/到期
const arg = (typeof $argument === "object" && $argument) ? $argument : {};
const subs = [
  { name: arg.name1 || "守候", url: arg.sub1 },
  { name: arg.name2 || "ikuuu", url: arg.sub2 },
  { name: arg.name3 || "蛋挞云", url: arg.sub3 },
].filter(s => s.url && /^https?:\/\//.test(s.url));
const thresholdGB = Number(arg.threshold) || 10;
const alwaysNotify = arg.always !== false && arg.always !== "false";

function fmt(bytes) {
  if (!isFinite(bytes)) return "?";
  const gb = bytes / 1073741824;
  return gb >= 100 ? gb.toFixed(0) + "GB" : gb.toFixed(1) + "GB";
}
function parseInfo(header) {
  const info = {};
  String(header || "").split(";").forEach(part => {
    const [k, v] = part.split("=").map(s => (s || "").trim());
    if (k) info[k] = Number(v);
  });
  return info;
}
function query(sub) {
  return new Promise(resolve => {
    $httpClient.get({ url: sub.url, headers: { "User-Agent": "Loon" }, timeout: 15 }, (err, resp) => {
      if (err || !resp) return resolve({ name: sub.name, error: "请求失败" });
      const headers = resp.headers || {};
      const key = Object.keys(headers).find(k => k.toLowerCase() === "subscription-userinfo");
      if (!key) return resolve({ name: sub.name, error: "机场未返回流量信息" });
      const info = parseInfo(headers[key]);
      const used = (info.upload || 0) + (info.download || 0);
      const total = info.total || 0;
      resolve({ name: sub.name, used, total, remain: total - used, expire: info.expire || 0 });
    });
  });
}
(async () => {
  if (!subs.length) {
    $notification.post("机场流量查询", "还没填订阅链接", "打开插件参数，把守候/ikuuu/蛋挞云的订阅链接填进去");
    return $done();
  }
  const results = await Promise.all(subs.map(query));
  const lines = [];
  let alert = false;
  for (const r of results) {
    if (r.error) { lines.push(`${r.name}：${r.error}`); continue; }
    let line = `${r.name}：剩余 ${fmt(r.remain)} / 共 ${fmt(r.total)}`;
    if (r.expire) {
      const days = Math.ceil((r.expire * 1000 - Date.now()) / 86400000);
      line += `，${days} 天后到期`;
      if (days <= 7) alert = true;
    }
    if (r.remain < thresholdGB * 1073741824) alert = true;
    lines.push(line);
  }
  if (alwaysNotify || alert) {
    $notification.post("机场流量" + (alert ? " ⚠️" : ""), "", lines.join("\n"));
  }
  $done();
})();
