"""Optional acceptance run: start npm run dev, then python3 encounter_browser.py."""
from playwright.sync_api import sync_playwright, expect
import os

with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=os.getenv("CHROMIUM_PATH", "/usr/bin/chromium"))
    base = os.getenv("DEMO_URL", "http://127.0.0.1:8790")

    def enter(door, title):
        page = browser.new_context().new_page()
        page.goto(base)
        expect(page.locator("#wake-chat .mc-msg")).to_have_text("Hi，你醒啦。现在是 2008 年。想先干嘛？")
        page.get_by_role("link", name=door).click()
        expect(page.locator("#room-title")).to_have_text(title)
        return page

    for door, title in [("打开电视看《快乐大本营》","老影视剧"), ("翻翻抽屉里的宝贝","童年旧物")]:
        page = enter(door, title)
        expect(page.locator("#meet-panel")).to_be_hidden()

    a, b = [enter("出门找小朋友玩","大象滑梯") for _ in range(2)]
    def join(page, memory):
        panel = page.locator("#meet-panel")
        panel.get_by_role("textbox").fill(memory)
        submit = panel.get_by_role("button",name="留下纸条并参与")
        expect(submit).to_be_disabled()
        panel.get_by_role("checkbox").check()
        submit.click()

    join(a,"湖边的小亭子")
    expect(a.locator("#meet-content")).to_contain_text("暂时没有")
    join(b,"滑梯在湖边")
    expect(b.locator("#meet-content")).to_contain_text("有小亭子吗")
    b.get_by_role("button",name="记得有").click()
    expect(b.locator("#meet-content")).to_contain_text("你可以这样开口")
    b.get_by_role("button",name="我愿意连接").click()
    expect(b.locator("#meet-content")).to_contain_text("等待另一位")
    expect(b.locator("#meet-content")).not_to_contain_text("交换一张旧照片")
    a.get_by_role("button",name="刷新进展").click()
    expect(a.locator("#meet-content")).not_to_contain_text("交换一张旧照片")
    a.get_by_role("button",name="我愿意连接").click()
    expect(a.locator("#meet-content")).to_contain_text("交换一张旧照片")
    b.get_by_role("button",name="刷新进展").click()
    expect(b.locator("#meet-content")).to_contain_text("双方都愿意")
    a.get_by_role("button",name="撤回并退出").click()
    expect(a.get_by_role("button",name="留下纸条并参与")).to_be_disabled()
    b.get_by_role("button",name="刷新进展").click()
    expect(b.locator("#meet-content")).to_contain_text("暂时没有")
    browser.close()
    print("PASS: opening, three doors, two independent visitors, one question, mutual consent and withdrawal")
