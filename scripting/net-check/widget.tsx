// 出口 IP + 服务连通性检测 · 桌面小组件 v1.1.0
// 作者：Cameron（AI 辅助生成）
// 小组件只测代表性服务（小尺寸 6 个，中/大尺寸 10 个），完整 14 个在主界面测。
// 刷新策略：请求系统 15 分钟后刷新，实际时机由 iOS 决定，不是实时。

import { HStack, Script, Spacer, Text, VStack, Widget } from "scripting"

type Svc = { name: string; url: string; region: string }
type Res = { name: string; region: string; ok: boolean; ms: number }

const ALL: Svc[] = [
  { name: "Telegram", url: "https://telegram.org", region: "香港" },
  { name: "X", url: "https://x.com", region: "香港" },
  { name: "Instagram", url: "https://www.instagram.com", region: "香港" },
  { name: "Steam", url: "https://store.steampowered.com", region: "香港" },
  { name: "TikTok", url: "https://www.tiktok.com", region: "新加坡" },
  { name: "Google", url: "https://www.google.com/generate_204", region: "新加坡" },
  { name: "GitHub", url: "https://github.com", region: "新加坡" },
  { name: "PayPal", url: "https://www.paypal.com", region: "美国" },
  { name: "ChatGPT", url: "https://chatgpt.com", region: "美国" },
  { name: "百度直连", url: "https://www.baidu.com", region: "直连" },
]

const SMALL_PICK = ["Telegram", "Instagram", "Google", "GitHub", "ChatGPT", "百度直连"]

const COUNTRY_ZH: Record<string, string> = {
  HK: "香港", SG: "新加坡", US: "美国", JP: "日本", TW: "台湾", CN: "中国大陆",
  KR: "韩国", GB: "英国", DE: "德国", FR: "法国", NL: "荷兰", AU: "澳大利亚",
  CA: "加拿大", IN: "印度", MY: "马来西亚", TH: "泰国", VN: "越南", PH: "菲律宾",
}

const UA = { "User-Agent": "Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X)" }

async function fetchIp(): Promise<{ ip: string; place: string }> {
  try {
    const res = await fetch("https://ipwho.is/", { timeout: 6, headers: UA })
    const d = await res.json()
    if (d?.success && d.ip) {
      const country = COUNTRY_ZH[d.country_code] || d.country
      return { ip: d.ip, place: [country, d.city].filter(Boolean).join(" · ") }
    }
    throw new Error("no data")
  } catch (_) {
    try {
      const res = await fetch("https://www.cloudflare.com/cdn-cgi/trace", { timeout: 6, headers: UA })
      const text = await res.text()
      const kv: Record<string, string> = {}
      text.split("\n").forEach(line => {
        const i = line.indexOf("=")
        if (i > 0) kv[line.slice(0, i)] = line.slice(i + 1)
      })
      if (kv.ip) return { ip: kv.ip, place: COUNTRY_ZH[kv.loc] || kv.loc || "" }
      throw new Error("no data")
    } catch (_) {
      const res = await fetch("https://api.ipify.org?format=json", { timeout: 6, headers: UA })
      const d = await res.json()
      if (d?.ip) return { ip: d.ip, place: "" }
      throw new Error("ip failed")
    }
  }
}

async function checkOne(s: Svc): Promise<Res> {
  const start = Date.now()
  try {
    await fetch(s.url, { method: "GET", timeout: 6, headers: UA })
    return { name: s.name, region: s.region, ok: true, ms: Date.now() - start }
  } catch (_) {
    return { name: s.name, region: s.region, ok: false, ms: Date.now() - start }
  }
}

function dot(r: Res): string {
  return r.ok ? "●" : "●"
}

function dotColor(r: Res): string {
  if (!r.ok) return "systemRed"
  return r.ms > 1500 ? "systemOrange" : "systemGreen"
}

async function main() {
  const family = Widget.family
  const isSmall = family === "systemSmall" || String(family).startsWith("accessory")
  const services = isSmall ? ALL.filter(s => SMALL_PICK.includes(s.name)) : ALL

  const [ipResult, results] = await Promise.all([
    fetchIp().catch(() => ({ ip: "查询失败", place: "" })),
    Promise.all(services.map(checkOne)),
  ])

  const okCount = results.filter(r => r.ok).length
  const failed = results.filter(r => !r.ok)
  const now = new Date()
  const pad = (n: number) => String(n).padStart(2, "0")
  const timeText = `${pad(now.getHours())}:${pad(now.getMinutes())}`

  const header = (
    <HStack spacing={6}>
      <Text font="caption" foregroundStyle="secondaryLabel">出口 IP</Text>
      <Spacer />
      <Text font="caption" foregroundStyle="tertiaryLabel">{timeText} 更新</Text>
    </HStack>
  )

  const ipBlock = (
    <VStack alignment="leading" spacing={2}>
      <Text font="headline" foregroundStyle="label">{ipResult.ip}</Text>
      {ipResult.place ? (
        <Text font="caption" foregroundStyle="secondaryLabel">{ipResult.place}</Text>
      ) : null}
    </VStack>
  )

  const summary = (
    <Text
      font="subheadline"
      foregroundStyle={failed.length > 0 ? "systemRed" : "systemGreen"}
    >
      {failed.length > 0
        ? `连通 ${okCount}/${results.length} · ${failed.map(r => r.name).join("、")} 不通`
        : `全部连通 ${okCount}/${results.length}`}
    </Text>
  )

  let view
  if (String(family).startsWith("accessory")) {
    view = (
      <VStack alignment="leading" spacing={2} padding={8}>
        <Text font="caption" foregroundStyle="label">{ipResult.ip}</Text>
        <Text font="caption2" foregroundStyle="secondaryLabel">
          {ipResult.place ? `${ipResult.place} · ` : ""}连通 {okCount}/{results.length}
        </Text>
      </VStack>
    )
  } else if (isSmall) {
    view = (
      <VStack alignment="leading" spacing={6} padding={14} widgetBackground="systemBackground">
        {header}
        {ipBlock}
        <Spacer />
        {summary}
      </VStack>
    )
  } else if (family === "systemLarge" || family === "systemExtraLarge" || family === "systemExtraLargePortrait") {
    view = (
      <VStack alignment="leading" spacing={8} padding={16} widgetBackground="systemBackground">
        {header}
        {ipBlock}
        {summary}
        <VStack alignment="leading" spacing={5}>
          {results.map(r => (
            <HStack key={r.name} spacing={6}>
              <Text font="caption" foregroundStyle={dotColor(r) as any}>{dot(r)}</Text>
              <Text font="subheadline" foregroundStyle="label">{r.name}</Text>
              <Text font="caption" foregroundStyle="tertiaryLabel">{r.region}</Text>
              <Spacer />
              <Text font="caption" foregroundStyle="secondaryLabel">
                {r.ok ? `${r.ms} ms` : "不通"}
              </Text>
            </HStack>
          ))}
        </VStack>
        <Spacer />
      </VStack>
    )
  } else {
    // systemMedium：左 IP，右服务状态两列
    const half = Math.ceil(results.length / 2)
    const colA = results.slice(0, half)
    const colB = results.slice(half)
    const column = (rows: Res[]) => (
      <VStack alignment="leading" spacing={5}>
        {rows.map(r => (
          <HStack key={r.name} spacing={5}>
            <Text font="caption2" foregroundStyle={dotColor(r) as any}>{dot(r)}</Text>
            <Text font="caption" foregroundStyle="label">{r.name}</Text>
            <Text font="caption2" foregroundStyle="secondaryLabel">
              {r.ok ? `${r.ms}` : "不通"}
            </Text>
          </HStack>
        ))}
      </VStack>
    )
    view = (
      <VStack alignment="leading" spacing={8} padding={14} widgetBackground="systemBackground">
        {header}
        <HStack spacing={16}>
          <VStack alignment="leading" spacing={6}>
            {ipBlock}
            {summary}
          </VStack>
          <Spacer />
          {column(colA)}
          {column(colB)}
        </HStack>
      </VStack>
    )
  }

  Widget.present(view, {
    policy: "after",
    date: new Date(Date.now() + 1000 * 60 * 15),
  } as any)
  Script.exit()
}

main()
