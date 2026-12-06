"""Integration checks against a started Vite preview and Agent server."""
from os import getenv

from playwright.sync_api import expect, sync_playwright


with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=getenv("CHROMIUM_PATH"))
    base = getenv("INTEGRATION_URL", "http://127.0.0.1:4173")
    errors = []

    def enter(choice, scene):
        page = browser.new_context(reduced_motion="reduce").new_page()
        page.on("pageerror", lambda error: errors.append(str(error)))
        page.goto(base)
        expect(page.locator(".wake-chat .mc-msg")).to_have_text("Hi，你醒啦。现在是 2008 年。想先干嘛？")
        page.get_by_role("button", name=choice).click()
        expect(page.get_by_role("main")).to_have_attribute("aria-label", scene)
        image = page.get_by_role("img", name=scene, exact=True)
        expect(image).to_be_visible()
        assert image.evaluate("img => img.complete && img.naturalWidth > 0")
        return page

    living = enter("打开电视看《快乐大本营》", "室内 · 老家客厅")
    expect(living.get_by_role("button", name="在滑梯旁留张纸条")).to_have_count(0)
    living.get_by_role("button", name="电视机").click()
    expect(living).to_have_url(base + "/#living/tv")
    bedroom = enter("翻翻抽屉里的宝贝", "室内 · 卧室")
    expect(bedroom.get_by_role("button", name="在滑梯旁留张纸条")).to_have_count(0)
    bedroom.get_by_role("button", name="台式电脑").click()
    expect(bedroom).to_have_url(base + "/#bedroom/computer")
    a, b = (enter("出门找小朋友玩", "室外 · 大象滑梯") for _ in range(2))
    a.get_by_role("button", name="开门进客厅").click()
    expect(a).to_have_url(base + "/#living")
    a.get_by_role("button", name="返回室外").click()
    expect(a).to_have_url(base + "/#outdoor")

    for page, note in [(a, "湖边的小亭子"), (b, "滑梯在湖边")]:
        page.get_by_role("button", name="在滑梯旁留张纸条").click()
        dialog = page.get_by_role("dialog", name="在滑梯旁留张纸条")
        dialog.get_by_role("textbox").fill(note)
        submit = dialog.get_by_role("button", name="留下纸条并参与")
        expect(submit).to_be_disabled()
        dialog.get_by_role("checkbox").check()
        submit.click()

    expect(b.get_by_role("dialog")).to_contain_text("有小亭子吗？")
    b.get_by_role("button", name="记得有").click()
    b.get_by_role("button", name="我愿意连接").click()
    expect(b.get_by_role("dialog")).to_contain_text("等待另一位")
    expect(b.get_by_role("dialog")).not_to_contain_text("交换一张旧照片")
    a.get_by_role("button", name="刷新进展").click()
    a.get_by_role("button", name="我愿意连接").click()
    expect(a.get_by_role("dialog")).to_contain_text("交换一张旧照片")
    b.get_by_role("button", name="刷新进展").click()
    expect(b.get_by_role("dialog")).to_contain_text("交换一张旧照片")
    a.get_by_role("button", name="撤回并退出").click()
    b.get_by_role("button", name="刷新进展").click()
    expect(b.get_by_role("dialog")).to_contain_text("暂时没有")

    a.get_by_role("button", name="关闭").click()
    a.get_by_role("button", name="帮我找那座滑梯").click()
    a.get_by_role("textbox", name="写下你的回答").fill("滑梯在湖边")
    a.get_by_role("button", name="发送", exact=True).click()
    a.get_by_role("button", name="查看线索 DEMO-01").click()
    expect(a.get_by_role("status")).to_contain_text("湖边")
    b.get_by_role("button", name="湖边滑梯 · 体验追问").click()
    expect(b.get_by_role("dialog")).to_contain_text("模拟访客 · 单人演示")
    expect(b.get_by_role("dialog")).to_contain_text("有小亭子吗？")
    b.get_by_role("button", name="不是").click()
    expect(b.get_by_role("dialog")).to_contain_text("共同细节还不够")
    b.get_by_role("button", name="家属院晾衣场 · 直接匹配").click()
    expect(b.get_by_role("dialog")).to_contain_text("模拟访客都提到")
    expect(b.get_by_role("dialog")).not_to_contain_text("交换一张旧照片")
    b.get_by_role("button", name="模拟双方愿意").click()
    expect(b.get_by_role("dialog")).to_contain_text("演示完成")
    expect(b.get_by_role("dialog")).to_contain_text("交换一张旧照片")
    b.get_by_role("button", name="倒着滑 · 匹配共同玩法").click()
    expect(b.get_by_role("dialog")).to_contain_text("最清楚的是哪一幕")
    b.get_by_role("button", name="结束演示").click()
    b.get_by_role("button", name="查看我的纸条").click()
    expect(b.get_by_role("dialog")).to_contain_text("暂时没有")
    assert not errors, errors
    print("PASS: three direct entrances, scene images, television and computer, paired consent and withdrawal, seek evidence, isolated solo demos")
