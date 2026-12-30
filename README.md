# Loon 插件与规则镜像

作者：Cameron。插件由 AI 辅助生成，本人实测维护。

## 插件

| 插件 | 版本 | 更新日期 | 状态 | 安装链接 | 更新日志 |
| --- | --- | --- | --- | --- | --- |
| 游民星空去广告 | v1.0.0 | 2026-12-31 | 维护中 | [gamersky-adblock.lpx](https://raw.githubusercontent.com/Gory403562/loon-plugins/main/gamersky-adblock.lpx) | [日志](changelogs/gamersky.md) |
| 多邻国去广告 | v1.0.0 | 2026-12-31 | 维护中 | [duolingo-adblock.lpx](https://raw.githubusercontent.com/Gory403562/loon-plugins/main/duolingo-adblock.lpx) | [日志](changelogs/duolingo.md) |
| 懂车帝去广告 | v1.0.0 | 2026-12-31 | 定格 | [dongchedi-adblock.lpx](https://raw.githubusercontent.com/Gory403562/loon-plugins/main/dongchedi-adblock.lpx) | [日志](changelogs/dongchedi.md) |
| 美团外卖去广告 | v1.0.0 | 2026-12-31 | 定格 | [meituan-adblock.lpx](https://raw.githubusercontent.com/Gory403562/loon-plugins/main/meituan-adblock.lpx) | [日志](changelogs/meituan.md) |
| 机场流量查询 | v1.0.0 | 2026-12-31 | 实验 | [airport-traffic.lpx](https://raw.githubusercontent.com/Gory403562/loon-plugins/main/airport-traffic.lpx) | [日志](changelogs/airport-traffic.md) |

在 Loon 中通过「配置 → 插件 → 添加插件」，粘贴安装链接即可。去广告插件需开启 MitM 并信任证书，装完清对应 App 缓存、杀后台冷启动生效。

版本号写在插件描述开头（Loon 插件头没有独立的版本字段），规则见 [VERSIONING.md](VERSIONING.md)。

## Scripting 脚本

| 脚本 | 版本 | 更新日期 | 状态 | 源码 | 更新日志 |
| --- | --- | --- | --- | --- | --- |
| 出口IP与连通性检测 | v1.1.0 | 2026-12-31 | 维护中 | [scripting/net-check](scripting/net-check/) | [日志](changelogs/net-check.md) |

Scripting 脚本源码在 `scripting/` 下，版本号在各自 `script.json` 的 `version` 字段；导入方式见脚本目录内 README。

## 规则镜像

`rules/` 下是 MagicRule 规则集的镜像（20 条），每日检查上游，有更新才同步，提交信息带日期与更新条数。根目录 `fallback*.list` 是镜像失效时的兜底规则，严格排在镜像订阅之后使用。

镜像与兜底文件路径保持稳定，不要随意移动或改名，Loon 配置按 raw 地址订阅。
