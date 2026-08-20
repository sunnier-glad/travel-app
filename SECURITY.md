# Security Policy

## Reporting a vulnerability

请不要在公开 Issue 中提交密码、Token、服务器地址或可复现的生产数据。发现安全问题时，请通过仓库维护者公开资料中的私密联系方式报告，并提供最小化复现步骤。

## Credential policy

- 真实配置仅存放在 `.env.local`、`server/.env` 或部署平台的 Secret 管理中。
- 禁止提交数据库密码、SMTP 授权码、地图 Key、AI Key、SSH 凭据和 Android 签名文件。
- 测试数据应使用 `example.com`、`localhost` 和占位值。
- 一旦凭据进入 Git 历史，应先轮换凭据，再清理历史。

## Supported version

本项目仍处于内测开发阶段，安全修复只保证进入最新发布版本。
