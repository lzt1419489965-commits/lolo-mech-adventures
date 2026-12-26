from pathlib import Path
from playwright.sync_api import sync_playwright
path=Path(__file__).resolve().parents[1]
with sync_playwright() as api:
 browser=api.chromium.launch(executable_path=r'C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe',headless=True,args=['--disable-extensions','--no-first-run','--disable-background-networking'])
 page=browser.new_page(viewport={"width":960,"height":748},offline=True)
 page.goto((path/'原图与模型对照.html').as_uri())
 assert page.locator("img").evaluate_all("imgs=>imgs.every(i=>i.complete && i.naturalWidth>0)")
 for label,x in [('原截图',100),('精修模型',0),('滑动对照',48)]:
  page.get_by_text(label,exact=True).click()
  assert float(page.locator("input").input_value())==x
 page.locator("input").press("ArrowRight")
 assert float(page.locator("input").input_value())>48
 page.screenshot(path=path/'制作/check/图像对照测试.png')
 page.set_viewport_size({"width":375,"height":667})
 assert page.evaluate("document.body.scrollWidth<=innerWidth")
 print("Images and controls OK",page.title())
 browser.close()
