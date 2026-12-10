"""UI smoke test: phone-sized Chrome against `wrangler dev`. Saves screenshots to /tmp/shots.
Run: python3 tests/ui_smoke.py  (needs wrangler dev on :8787 and the admin from tests/api.test.mjs)"""
import json, os, time, urllib.request
from playwright.sync_api import sync_playwright

BASE = "http://localhost:8787"
OUT = "/tmp/shots"; os.makedirs(OUT, exist_ok=True)
KEY = {q["id"]: q["answer_index"] for q in json.load(open("data/questions.json"))}
stamp = str(int(time.time()))
email, pw = f"ui{stamp}@example.com", "Chem4Life!"
errors = []

def call(method, path, body=None, cookie=None):
    req = urllib.request.Request(BASE + path, method=method, data=json.dumps(body).encode() if body is not None else None,
                                 headers={**({"Content-Type": "application/json"} if body is not None else {}), **({"Cookie": cookie} if cookie else {})})
    with urllib.request.urlopen(req) as r:
        return json.loads(r.read() or b"{}"), r.headers.get("Set-Cookie")

with sync_playwright() as p:
    b = p.chromium.launch(executable_path="/usr/bin/google-chrome", args=["--no-sandbox"])
    ctx = b.new_context(viewport={"width": 390, "height": 844}, device_scale_factor=2, is_mobile=True, has_touch=True)
    page = ctx.new_page()
    page.on("pageerror", lambda e: errors.append(str(e)))
    page.on("console", lambda m: m.type == "error" and "fonts.g" not in m.text and errors.append(m.text))
    shot = lambda n: page.screenshot(path=f"{OUT}/{n}.png")

    # 1. login screen + request access
    page.goto(BASE + "/#/login"); page.wait_for_selector("#auth"); shot("01-login")
    page.click("[data-mode=join]"); page.fill("#dn", "Aisyah"); page.click("[data-l='Sec 4']")
    page.fill("#em", email); page.fill("#pw", pw); page.fill("#nt", "Sec 4 at Bedok"); shot("02-request")
    page.click("#auth .btn"); page.wait_for_selector("text=Request sent!"); shot("03-sent")

    # pending login message
    page.click("#back"); page.fill("#em", email); page.fill("#pw", pw); page.click("#auth .btn")
    page.wait_for_selector("text=still waiting"); shot("04-pending")

    # admin approves via API
    _, ck = call("POST", "/api/auth/login", {"email": "rid.learn@gmail.com", "password": "AdminPass!2026"})
    ck = ck.split(";")[0]
    users, _ = call("GET", "/api/admin/users?status=pending", cookie=ck)
    uid = next(u["id"] for u in users["users"] if u["email"] == email)
    call("POST", f"/api/admin/users/{uid}/approve", cookie=ck)

    # 2. login -> map
    page.click("#auth .btn"); page.wait_for_selector(".node.now"); time.sleep(0.8); page.evaluate("scrollTo(0,0)"); shot("05-map")

    # 3. play level 1: one wrong, then all right
    page.click("a.btn[href='#/play/1']"); page.wait_for_selector(".opt"); shot("06-question")
    for qi in range(5):
        page.wait_for_selector(".opt:not([disabled])")
        qid = page.evaluate("""() => { const t = document.querySelector('.qcard h2').textContent; return t; }""")
        # find the right option via the key: look up the question id from the page's options order
        opts = page.query_selector_all(".opt")
        target = None
        prompt = qid
        q = next(q for q in json.load(open("data/questions.json")) if q["level"] == 1 and q["prompt"] == prompt)
        right = KEY[q["id"]]
        for o in opts:
            if int(o.get_attribute("data-oi")) == (right if qi != 1 else (right + 1) % 4):
                target = o
        target.click(); page.wait_for_selector("#next")
        if qi == 1: shot("07-wrong-explained")
        if qi == 3: shot("08-combo")
        page.click("#next")
    page.wait_for_selector(".reveal .word"); time.sleep(2.2); shot("09-reward")
    page.click("#cont"); page.wait_for_selector(".score"); time.sleep(1.2); shot("10-results")

    # 4. the grid + element card
    page.goto(BASE + "/#/grid"); page.wait_for_selector("#pt .tile"); time.sleep(0.5); shot("11-grid")
    page.click("[data-z='11']"); page.wait_for_selector("#sheet .atom"); time.sleep(0.5); shot("12-element-sodium")
    page.click("#cl")
    page.click("[data-f=gas]"); time.sleep(0.3); shot("13-grid-gases")

    # 5. trophies, me, mistakes
    page.goto(BASE + "/#/trophies"); page.wait_for_selector(".troph"); shot("14-trophies")
    page.goto(BASE + "/#/me"); page.wait_for_selector("#out"); shot("15-me")
    page.goto(BASE + "/#/mistakes"); page.wait_for_selector("h1"); time.sleep(0.4); shot("16-mistakes")

    # 6. admin view
    page.click("text=Got it ✓") if page.query_selector("text=Got it ✓") else None
    page.context.clear_cookies()
    page.goto(BASE + "/#/login"); page.fill("#em", "rid.learn@gmail.com"); page.fill("#pw", "AdminPass!2026"); page.click("#auth .btn")
    page.wait_for_selector(".node"); page.goto(BASE + "/#/admin"); page.wait_for_selector(".adm"); page.click("[data-t=all]"); time.sleep(0.6); shot("17-admin")

    # 7. setup screen renders
    page.goto(BASE + "/#/setup"); page.wait_for_selector("#su"); shot("18-setup")
    b.close()

print("JS errors:", errors or "none")
print("shots:", sorted(os.listdir(OUT)))
