# GitHub 上传要求

## 上次怎么发布

[公开仓库](https://github.com/lzt1419489965-commits/lolo-mech-adventures) 的 main 分支首次提交为 [b3d3c6f](https://github.com/lzt1419489965-commits/lolo-mech-adventures/commit/b3d3c6f)，共 303 个文件，其中 10 个路径由 Git LFS 管理。依据该提交的 README、.gitignore 和 .gitattributes，仓库保存开发源码和选定模型，离线游戏成品在本地构建。历史记录未说明当时使用的上传客户端。

## 每次上传前

1. 从远端最新 main 建立独立工作副本，保留提交历史、MIT 许可、第三方声明及已有模型。按目录挑选变更，禁止把素材工作盘整个同步到公开仓库。
2. 收录游戏源码、构建脚本、依赖锁文件、必要运行数据、检查脚本和公开说明。新增模型先确认版本与公开范围。BLEND、GLB 和 hero-transform.json 继续用 Git LFS。龙卷风以「龙卷风/变形版」双手拇指换边版为准。
3. 排除 node_modules、缓存、备份、测试输出、生成的单文件游戏、原片、配乐、含音视频的 story-media.json、个人路径、凭据及内部操作记录。检查嵌入 JSON 或 HTML 的媒体。保留手写 HTML 模板。
4. 公开版缺少本地音乐和过场时，保留战斗音效和剧情对白，用角色头像代替过场。更新 README 的启动步骤和差异说明。新功能先交付并验证 HTML，桌面封装和安装包按需制作。
5. 在干净副本执行 git lfs pull、npm ci、npm run build，再进入「龙卷风出战」执行 node build.cjs。检查首页与剧情入口，核对暂存清单、隐私和大文件。异常先处理。

## 发布和回查

追加提交并正常推送到 origin/main，禁止强推。若远端已更新，先合并并重新验证。核对远端提交号、说明文档和文件清单，交付仓库链接、提交链接和未公开内容说明。
