# UIAgent V6 修复检测报告 - 2026-06-13

## 修复范围

1. 顶部 Skill 面板过高
   - 将 Skill 分类区从多组展开卡片压缩为“搜索/分类 + 横向 Skill 轨道”。
   - 保留分类筛选、类别 chip、Skill 小标签和横向滚动选择。
   - 720px 高度浏览器实测：`.canvas-shell` 顶部约 466px，首屏可见高度约 254px。

2. requirements.txt 缺依赖
   - 新增 `playwright`、`mysql-connector-python`、`pypdf`。
   - 覆盖当前 Playwright Skill、MySQL Skill、PDF 文本提取实际使用的包。

3. Slack 失败信息可能泄露 secret
   - Slack 发送异常统一经过 `redact_secret_text()`。
   - 脱敏 Slack webhook URL、`xox*` token、Authorization Bearer token。
   - `payload_without_secret()` 额外屏蔽 Slack secret 与 MySQL password。

4. Slack Test 不测试弹窗未保存输入
   - 前端测试请求现在携带弹窗里的 `slack_webhook_url`、`slack_bot_token`、`channel`。
   - 后端测试时临时合并这些未保存字段，不写入 config。
   - 空 secret 输入不会覆盖已保存 secret，避免保存后测试误判。

5. Stop 只中断前端请求
   - 前端每次运行生成 `client_run_id`。
   - Stop 会调用 `/api/run/cancel`，再 abort 当前 fetch。
   - 后端在运行开始、联网/浏览器/LLM 等关键步骤前后检查取消标记。
   - 已取消的 run 会以 HTTP 499 拒绝继续执行。

6. MySQL intent 函数重复定义
   - `mysql_user_wants_table_list()` 已从 3 份清理为 1 份。
   - 保留较完整的中英文识别版本。

## 检测结果

- `python -m py_compile app.py`：通过
- `node --check static/app.js`：通过
- `/health`：通过
- `/api/run/cancel`：通过，返回 `ok=true`
- 已取消 `client_run_id` 再调用 `/api/run`：通过，返回 HTTP 499
- Slack 未保存 webhook 测试：通过，请求使用临时 webhook；失败信息未泄露 webhook
- Slack 脱敏函数样例：通过，webhook/token 被替换为 `[redacted]`
- `scripts/smoke_test.py`：通过
- `scripts/playwright_skill_smoke.py http://127.0.0.1:8066`：通过
- 浏览器 1280x720 布局实测：通过，无 console error，画布首屏可见

## 注意事项

- Stop 对已经进入外部服务内部的单个 HTTP/浏览器调用仍是 best-effort；后端会在调用前后停止后续步骤和输出写入。
- Playwright 首次新环境部署仍需要执行浏览器安装：`python -m playwright install chromium`。
