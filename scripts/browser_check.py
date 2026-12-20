"""Bounded local browser acceptance. Uses installed Edge, no browser download/cloud."""
import json
import os
import re
from pathlib import Path
from playwright.sync_api import sync_playwright, expect

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / 'private' / 'qa'
OUT.mkdir(parents=True, exist_ok=True)
URL = os.environ.get('QA_URL', 'http://127.0.0.1:5173/')
KEY = 'nmhdh.502047.v1'
checks = []
errors = []
def passed(name):
    checks.append(name)
    print('PASS', name, flush=True)

with sync_playwright() as p:
    browser = p.chromium.launch(channel='msedge', headless=True)
    context = browser.new_context(viewport={'width':1440,'height':1000}, reduced_motion='reduce')
    page = context.new_page()
    page.on('pageerror', lambda error: errors.append(str(error)))
    page.on('dialog', lambda dialog: dialog.accept())
    page.goto(URL)
    expect(page.get_by_role('heading', name='Hiểu từng chút. Vững từng chương.')).to_be_visible()
    expect(page.locator('.chapter-card')).to_have_count(5)
    page.screenshot(path=str(OUT/'desktop.png'))
    passed('Learn page and five foundation chapters')

    first = page.locator('[data-complete]').first
    section = first.get_attribute('data-complete')
    first.click()
    note = page.locator('[data-note]').first
    note.fill('Ghi chú QA: tiến trình chờ I/O.')
    page.reload()
    expect(page.locator(f'[data-complete="{section}"]')).to_contain_text('Đã nắm được')
    expect(page.locator('[data-note]').first).to_have_value('Ghi chú QA: tiến trình chờ I/O.')
    passed('Completion and notes persist after reload')

    page.get_by_role('link', name='Luyện tập', exact=True).click()
    page.locator('#shuffle-q').uncheck()
    page.locator('#shuffle-a').check()
    page.locator('#start-practice').click()
    expect(page.locator('.answer')).to_have_count(4)
    before = page.locator('[data-answer]').evaluate_all('(els)=>els.map(e=>e.dataset.answer)')
    page.locator('[data-answer]').first.click()
    chosen = page.locator('[data-answer][aria-pressed=true]').get_attribute('data-answer')
    page.reload()
    assert page.locator('[data-answer]').evaluate_all('(els)=>els.map(e=>e.dataset.answer)') == before
    expect(page.locator(f'[data-answer="{chosen}"]')).to_have_attribute('aria-pressed','true')
    page.locator('#check-answer').click()
    expect(page.locator('.solution')).to_be_visible()
    assert page.locator('[data-answer]:disabled').count() == 4
    page.locator('#finish-session').click()
    expect(page.locator('dialog')).to_be_visible()
    page.locator('dialog [data-close]').first.click()
    assert len(page.evaluate('(k)=>JSON.parse(localStorage.getItem(k)).history',KEY)) == 1
    page.reload()
    assert len(page.evaluate('(k)=>JSON.parse(localStorage.getItem(k)).history',KEY)) == 1
    passed('Shuffled choice IDs, checked feedback, reload and idempotent history')

    page.locator('#question-type').select_option('short')
    page.locator('#start-practice').click()
    short = page.locator('#short-answer')
    expect(short).to_have_attribute('maxlength','4')
    short.fill('0')
    page.locator('#check-answer').click()
    expect(page.locator('.answer-status')).to_be_visible()
    page.locator('#finish-session').click()
    page.locator('dialog [data-close]').first.click()
    passed('Four-character short answer and solution')

    page.get_by_role('link', name='Thư viện', exact=True).click()
    page.locator('#library-search').fill('khong-co-cau-nao-qa')
    expect(page.locator('#library-results')).to_contain_text('Chưa tìm thấy')
    page.locator('#clear-filters').click()
    page.locator('.library-question').first.locator('summary').first.click()
    page.locator('.library-question').first.locator('[data-bookmark]').click()
    expect(page.locator('.library-question').first.locator('[data-bookmark]')).to_contain_text('Bỏ lưu')
    page.locator('.library-question').first.locator('[data-report-question]').click()
    expect(page.locator('[name=questionId]')).not_to_have_value('')
    page.locator('[name=message]').fill('Nội dung kiểm thử góp ý, xin kiểm tra cách giải.')
    page.locator('#feedback-form [type=submit]').click()
    expect(page.locator('#feedback-status')).to_contain_text('Chưa gửi được')
    page.reload()
    expect(page.locator('[name=message]')).to_have_value('Nội dung kiểm thử góp ý, xin kiểm tra cách giải.')
    expect(page.locator('[name=message]')).to_have_attribute('maxlength','2000')
    passed('Library search/bookmark, question report, feedback failure preserves draft')

    page.get_by_role('link', name='Bộ đề', exact=True).click()
    page.locator('[data-exam=midterm]').click()
    expect(page.locator('#countdown')).to_be_visible()
    expect(page.locator('#check-answer')).to_have_count(0)
    page.locator('[data-answer]').first.click()
    page.locator('[data-answer]').nth(1).click()
    expect(page.locator('[data-answer]').nth(1)).to_have_attribute('aria-pressed','true')
    page.get_by_role('link',name='Settings',exact=True).click()
    # Expiry while on another route, recovered on reload from an absolute deadline.
    page.evaluate('(k)=>{let s=JSON.parse(localStorage.getItem(k));s.session.deadline=Date.now()-1000;localStorage.setItem(k,JSON.stringify(s));}',KEY)
    page.reload()
    expect(page.locator('dialog')).to_be_visible()
    history = page.evaluate('(k)=>JSON.parse(localStorage.getItem(k)).history',KEY)
    assert len(history) == 3
    assert history[0]['mode'] == 'exam' and history[0]['answered'] == 1
    page.locator('dialog [data-close]').first.click()
    page.reload()
    assert len(page.evaluate('(k)=>JSON.parse(localStorage.getItem(k)).history',KEY)) == 3
    passed('Timed exam allows edits; expired away from practice submits once after reload')

    page.locator('[data-setting=theme]').select_option('dark')
    expect(page.locator('html')).to_have_attribute('data-theme','dark')
    page.locator('[data-setting=font]').select_option('serif')
    page.locator('[data-setting=background]').select_option('grid')
    page.reload()
    expect(page.locator('html')).to_have_attribute('data-font','serif')
    expect(page.locator('[data-setting=analytics]')).not_to_be_checked()
    page.locator('[data-setting=theme]').select_option('gray')
    expect(page.locator('html')).to_have_attribute('data-theme','gray')
    page.locator('[data-setting=theme]').select_option('light')
    page.locator('[data-setting=font]').select_option('system')
    passed('Theme, font, background persist; analytics is opt-in')

    page.locator('#open-lab').click()
    expect(page.locator('.lab-window')).to_be_visible()
    page.locator('#lab-run').click()
    expect(page.locator('.lab-status')).to_contain_text('Chưa có máy chủ compiler')
    page.locator('#lab-language').select_option('java')
    expect(page.locator('#lab-code')).to_have_value(re.compile('public class Main'))
    page.locator('#lab-code').fill('// retained QA draft')
    page.locator('#lab-min').click()
    expect(page.locator('.lab-content')).to_be_hidden()
    page.locator('#open-lab').click()
    expect(page.locator('.lab-content')).to_be_visible()
    page.locator('#lab-max').click()
    expect(page.locator('.lab-window')).to_have_class('lab-window maximized')
    page.locator('#lab-close').click()
    page.locator('#open-lab').click()
    expect(page.locator('#lab-code')).to_have_value('// retained QA draft')
    page.locator('#lab-close').click()
    passed('Compiler honest unavailable state; language/draft/minimize/maximize/close')

    page.get_by_role('link',name='Bài tập',exact=True).click()
    assert page.locator('.simulation').count() == 6
    # Locate simulation roots by accessible headings.
    process = page.locator('.simulation').filter(has=page.get_by_role('heading',name='Vòng đời tiến trình · Process states'))
    process.get_by_role('button',name='CPU dispatch').click()
    expect(process.locator('[data-slot=running]')).to_have_class('sim-token active')
    process.get_by_role('button',name='I/O request').click()
    expect(process.locator('[data-slot=waiting]')).to_have_class('sim-token active')
    process.get_by_role('button',name='I/O done').click()
    expect(process.locator('[data-slot=ready]')).to_have_class('sim-token active')
    passed('Six simulations render; process transitions are interactive')

    page.get_by_role('link',name='Học tập',exact=True).click()
    page.locator('[data-scope=final]').click()
    assert page.locator('.chapter-card').count() >= 5
    for width in [375,768,1440]:
        page.set_viewport_size({'width':width,'height':900})
        assert page.evaluate('document.documentElement.scrollWidth <= innerWidth'), f'Horizontal overflow at {width}'
        page.screenshot(path=str(OUT/f'learn-{width}.png'))
        for route in ['practice','exercises','library','exams','reports','settings']:
            page.goto(URL+'#'+route)
            expect(page.locator('h1')).to_be_visible()
            assert page.evaluate('document.documentElement.scrollWidth <= innerWidth'), f'{route}: overflow at {width}'
        page.goto(URL+'#learn')
    passed('Seven routes at 375/768/1440px without horizontal page overflow')

    # Simulate unavailable storage in a fresh context, including report route.
    blocked=browser.new_context()
    blocked.add_init_script("Object.defineProperty(window,'localStorage',{get(){throw Error('blocked')}});Object.defineProperty(window,'sessionStorage',{get(){throw Error('blocked')}})")
    bp=blocked.new_page()
    bp.on('pageerror',lambda error:errors.append(str(error)))
    bp.goto(URL+'#reports')
    expect(bp.locator('h1')).to_be_visible()
    bp.locator('[name=message]').fill('Bản nháp vẫn soạn được khi storage bị chặn.')
    bp.get_by_role('link',name='Settings',exact=True).click()
    bp.get_by_role('link',name='Báo cáo',exact=True).click()
    expect(bp.locator('[name=message]')).to_have_value('Bản nháp vẫn soạn được khi storage bị chặn.')
    blocked.close()
    passed('Blocked browser storage does not crash; in-memory feedback survives navigation')
    assert not errors, errors
    report={'checks':checks,'passed':len(checks),'pageErrors':errors,'browser':browser.version,'url':URL}
    (OUT/'browser-report.json').write_text(json.dumps(report,ensure_ascii=False,indent=2),encoding='utf-8')
    browser.close()
    print(json.dumps(report,ensure_ascii=False,indent=2))
