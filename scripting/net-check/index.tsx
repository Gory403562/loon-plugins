// 出口 IP + 服务连通性检测 v1.1.0
// 作者：Cameron（AI 辅助生成）
// 说明：任意 HTTP 响应（包括 403 / 302）都算「通」，只有网络错误或超时才算「不通」。
// 出口 IP 只反映 IP 查询域名走的那条路由（通常是漏网之鱼），不代表每个服务的出口。

import {
  Button,
  HStack,
  List,
  Navigation,
  NavigationStack,
  Script,
  Section,
  Spacer,
  Text,
  VStack,
  useEffect,
  useState,
} from "scripting"

type Service = {
  name: string
  url: string
  expect: string // 按当前 Loon 策略组预期的出口地区
}

type Result = {
  name: string
  expect: string
  state: "pending" | "ok" | "fail"
  ms?: number
  code?: number
  error?: string
}

type IpInfo = {
  ip: string
  place: string
  org: string
  source: string
}

const SERVICES: Service[] = [
  { name: "Telegram", url: "https://telegram.org", expect: "香港" },
  { name: "X", url: "https://x.com", expect: "香港" },
  { name: "Instagram", url: "https://www.instagram.com", expect: "香港" },
  { name: "Threads", url: "https://www.threads.net", expect: "香港" },
  { name: "TMDB", url: "https://www.themoviedb.org", expect: "香港" },
  { name: "Steam", url: "https://store.steampowered.com", expect: "香港" },
  { name: "TikTok", url: "https://www.tiktok.com", expect: "新加坡" },
  { name: "Google", url: "https://www.google.com/generate_204", expect: "新加坡" },
  { name: "GitHub", url: "https://github.com", expect: "新加坡" },
  { name: "PayPal", url: "https://www.paypal.com", expect: "美国" },
  { name: "ChatGPT", url: "https://chatgpt.com", expect: "美国" },
  { name: "Grok", url: "https://grok.com", expect: "美国" },
  { name: "Muse", url: "https://muse.ai", expect: "美国" },
  { name: "国内直连（百度）", url: "https://www.baidu.com", expect: "直连" },
]

const TIMEOUT_SEC = 8
const BATCH = 5

const COUNTRY_ZH: Record<string, string> = {
  HK: "香港", SG: "新加坡", US: "美国", JP: "日本", TW: "台湾", CN: "中国大陆",
  KR: "韩国", GB: "英国", DE: "德国", FR: "法国", NL: "荷兰", AU: "澳大利亚",
  CA: "加拿大", IN: "印度", MY: "马来西亚", TH: "泰国", VN: "越南", PH: "菲律宾",
  ID: "印度尼西亚", RU: "俄罗斯", CH: "瑞士", SE: "瑞典", ES: "西班牙", IT: "意大利",
}

// 多数据源依次尝试：IP 查询域名常被代理规则集拒绝（防泄露检测），
// 所以备了 6 个不同域名的源，任意一个通即可。全失败时把每个源的失败原因带出来方便排查。
async function fetchIp(): Promise<IpInfo> {
  const attempts: string[] = []
  const ua = { "User-Agent": "Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X)" }

  const sources: { name: string; run: () => Promise<IpInfo> }[] = [
    {
      name: "ipwho.is",
      run: async () => {
        const res = await fetch("https://ipwho.is/", { timeout: 6, headers: ua })
        const d = await res.json()
        if (!d?.success || !d.ip) throw new Error(`HTTP ${res.status} 无数据`)
        const country = COUNTRY_ZH[d.country_code] || d.country
        const place = [country, d.region, d.city].filter(Boolean).join(" · ")
        return { ip: d.ip, place: place || "未知地区", org: d.connection?.org || d.connection?.isp || "", source: "ipwho.is" }
      },
    },
    {
      name: "Cloudflare",
      run: async () => {
        const res = await fetch("https://www.cloudflare.com/cdn-cgi/trace", { timeout: 6, headers: ua })
        const text = await res.text()
        const kv: Record<string, string> = {}
        text.split("\n").forEach(line => {
          const i = line.indexOf("=")
          if (i > 0) kv[line.slice(0, i)] = line.slice(i + 1)
        })
        if (!kv.ip) throw new Error(`HTTP ${res.status} 无数据`)
        const place = COUNTRY_ZH[kv.loc] || kv.loc || "未知地区"
        return { ip: kv.ip, place, org: kv.colo ? `Cloudflare ${kv.colo}` : "", source: "Cloudflare trace" }
      },
    },
    {
      name: "ip.sb",
      run: async () => {
        const res = await fetch("https://api.ip.sb/geoip", { timeout: 6, headers: ua })
        const d = await res.json()
        if (!d?.ip) throw new Error(`HTTP ${res.status} 无数据`)
        const country = COUNTRY_ZH[d.country_code] || d.country
        const place = [country, d.region, d.city].filter(Boolean).join(" · ")
        return { ip: d.ip, place: place || "未知地区", org: d.organization || d.isp || "", source: "ip.sb" }
      },
    },
    {
      name: "ipinfo.io",
      run: async () => {
        const res = await fetch("https://ipinfo.io/json", { timeout: 6, headers: ua })
        const d = await res.json()
        if (!d?.ip) throw new Error(`HTTP ${res.status} 无数据`)
        const country = COUNTRY_ZH[d.country] || d.country
        const place = [country, d.region, d.city].filter(Boolean).join(" · ")
        return { ip: d.ip, place: place || "未知地区", org: d.org || "", source: "ipinfo.io" }
      },
    },
    {
      name: "ipapi.co",
      run: async () => {
        const res = await fetch("https://ipapi.co/json/", { timeout: 6, headers: ua })
        const d = await res.json()
        if (!d?.ip) throw new Error(`HTTP ${res.status} ${d?.reason || "无数据"}`)
        const place = [d.country_name, d.region, d.city].filter(Boolean).join(" · ")
        return { ip: d.ip, place: place || "未知地区", org: d.org || "", source: "ipapi.co" }
      },
    },
    {
      name: "ipify",
      run: async () => {
        const res = await fetch("https://api.ipify.org?format=json", { timeout: 6, headers: ua })
        const d = await res.json()
        if (!d?.ip) throw new Error(`HTTP ${res.status} 无数据`)
        return { ip: d.ip, place: "地区未知（该源只有 IP）", org: "", source: "ipify" }
      },
    },
  ]

  for (const s of sources) {
    try {
      return await s.run()
    } catch (e) {
      const msg = String(e)
      attempts.push(`${s.name}：${msg.includes("Timeout") || msg.includes("timed out") ? "超时" : msg.slice(0, 60)}`)
    }
  }
  throw new Error(attempts.join("\n"))
}

async function checkOne(s: Service): Promise<Result> {
  const start = Date.now()
  try {
    const res = await fetch(s.url, {
      method: "GET",
      timeout: TIMEOUT_SEC,
      headers: { "User-Agent": "Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X)" },
    })
    return {
      name: s.name,
      expect: s.expect,
      state: "ok",
      ms: Date.now() - start,
      code: res.status,
    }
  } catch (e) {
    const msg = String(e)
    return {
      name: s.name,
      expect: s.expect,
      state: "fail",
      ms: Date.now() - start,
      error: msg.includes("Timeout") || msg.includes("timed out") ? "超时" : "连接失败",
    }
  }
}

function statusText(r: Result): string {
  if (r.state === "pending") return "检测中…"
  if (r.state === "ok") return `${r.ms} ms · HTTP ${r.code}`
  return `${r.error || "失败"} · ${r.ms} ms`
}

function statusColor(r: Result): string {
  if (r.state === "pending") return "secondaryLabel"
  if (r.state === "fail") return "systemRed"
  if ((r.ms ?? 0) > 1500) return "systemOrange"
  return "systemGreen"
}

let autoStarted = false

function App() {
  const [ip, setIp] = useState<IpInfo | null>(null)
  const [ipError, setIpError] = useState<string>("")
  const [results, setResults] = useState<Result[]>(
    SERVICES.map(s => ({ name: s.name, expect: s.expect, state: "pending" as const }))
  )
  const [running, setRunning] = useState(false)
  const [doneAt, setDoneAt] = useState<string>("")
  const [copied, setCopied] = useState(false)

  async function runAll() {
    if (running) return
    setRunning(true)
    setCopied(false)
    setIp(null)
    setIpError("")
    setResults(SERVICES.map(s => ({ name: s.name, expect: s.expect, state: "pending" as const })))

    const ipPromise = fetchIp()
      .then(info => setIp(info))
      .catch(e => setIpError(`IP 查询失败，6 个数据源都没通：\n${String(e?.message || e)}`))

    // 分批并发，避免 14 个请求一起挤节点把延迟测虚高
    for (let i = 0; i < SERVICES.length; i += BATCH) {
      const batch = SERVICES.slice(i, i + BATCH)
      const batchResults = await Promise.all(batch.map(checkOne))
      setResults(prev => {
        const next = [...prev]
        batchResults.forEach((r, j) => {
          next[i + j] = r
        })
        return next
      })
    }

    await ipPromise
    const now = new Date()
    const pad = (n: number) => String(n).padStart(2, "0")
    setDoneAt(`${pad(now.getHours())}:${pad(now.getMinutes())}:${pad(now.getSeconds())}`)
    setRunning(false)
  }

  useEffect(() => {
    if (!autoStarted) {
      autoStarted = true
      runAll()
    }
  }, [])

  const okCount = results.filter(r => r.state === "ok").length
  const failCount = results.filter(r => r.state === "fail").length

  async function copyReport() {
    const lines: string[] = []
    lines.push(`网络检测报告 ${doneAt}`)
    if (ip) lines.push(`出口 IP：${ip.ip}（${ip.place}${ip.org ? " · " + ip.org : ""}）`)
    else lines.push(`出口 IP：查询失败`)
    lines.push(`连通：${okCount}/${SERVICES.length}`)
    results.forEach(r => {
      const mark = r.state === "ok" ? "✅" : r.state === "fail" ? "❌" : "⏳"
      lines.push(`${mark} ${r.name}（预期${r.expect}）${statusText(r)}`)
    })
    const text = lines.join("\n")
    const g = globalThis as any
    if (g.Pasteboard?.setString) await g.Pasteboard.setString(text)
    else if (g.Clipboard?.copyText) g.Clipboard.copyText(text)
    setCopied(true)
  }

  return (
    <NavigationStack>
      <List navigationTitle="出口 IP 与连通性">
        <Section title="出口 IP">
          {ip ? (
            <VStack alignment="leading" spacing={4}>
              <Text font="title3" foregroundStyle="label">{ip.ip}</Text>
              <Text font="subheadline" foregroundStyle="secondaryLabel">
                {ip.place}{ip.org ? ` · ${ip.org}` : ""}
              </Text>
              <Text font="footnote" foregroundStyle="tertiaryLabel">
                数据源 {ip.source}，只反映查询域名走的路由（通常是漏网之鱼）
              </Text>
            </VStack>
          ) : ipError ? (
            <Text foregroundStyle="systemRed">{ipError}</Text>
          ) : (
            <Text foregroundStyle="secondaryLabel">查询中…</Text>
          )}
        </Section>

        <Section
          title={`服务连通性 ${running ? "（检测中）" : doneAt ? `· ${doneAt} 完成` : ""}`}
          footer={
            <Text font="footnote" foregroundStyle="tertiaryLabel">
              任意 HTTP 响应（包括 403 / 302）都算通，只有连接失败或超时才算不通。预期地区按当前 Loon 策略组填写，改了策略记得改脚本里的 expect。
            </Text>
          }
        >
          {results.map(r => (
            <HStack key={r.name} spacing={8}>
              <VStack alignment="leading" spacing={2}>
                <Text foregroundStyle="label">{r.name}</Text>
                <Text font="footnote" foregroundStyle="secondaryLabel">预期出口：{r.expect}</Text>
              </VStack>
              <Spacer />
              <Text font="subheadline" foregroundStyle={statusColor(r) as any}>
                {r.state === "ok" ? "● " : r.state === "fail" ? "● " : "○ "}
                {statusText(r)}
              </Text>
            </HStack>
          ))}
        </Section>

        <Section title="汇总">
          <HStack>
            <Text foregroundStyle="label">连通 {okCount} / {SERVICES.length}</Text>
            <Spacer />
            <Text foregroundStyle={failCount > 0 ? "systemRed" : "systemGreen"}>
              {running ? "检测中…" : failCount > 0 ? `${failCount} 个不通` : "全部正常"}
            </Text>
          </HStack>
          <Button title={running ? "检测中…" : "重新检测"} action={() => runAll()} />
          <Button title={copied ? "已复制报告 ✓" : "复制检测报告"} action={() => copyReport()} />
        </Section>
      </List>
    </NavigationStack>
  )
}

async function main() {
  await Navigation.present({ element: <App /> })
  Script.exit()
}

main()
