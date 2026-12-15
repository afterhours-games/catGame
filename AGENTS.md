# 喵夜撤離發布流程

每次完成使用者要求的遊戲修改後，同步發布到現有的 GitHub Pages，除非使用者另有指示。

1. 執行 `npm test`、`npm run build` 和 `npm run test:browser`，修正本次變更造成的問題。
2. 提交本次修改並推送至 `afterhours-games/catGame` 的 `main` 分支，由現有的 GitHub Actions 工作流程部署。
3. 等待部署完成，用全新的瀏覽器工作階段確認正式站載入新版且可以開始遊戲。回覆時提供固定網址 https://afterhours-games.github.io/catGame/ 。若發布或驗證遇到阻礙，說明實際進度。
