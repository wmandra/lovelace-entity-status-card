"""Browser tests for entity-status-card (stubbed hass, headless Chromium).

Run: python tests/test_card.py   (needs `pip install playwright` and
`playwright install chromium`).
"""
import asyncio
import sys
from pathlib import Path

from playwright.async_api import async_playwright

JS = (Path(__file__).resolve().parent.parent / "lovelace-entity-status-card.js").read_text()
HTML = "<html><body></body></html>"

EVALUATE = """async()=>{
  const S=(s,a={})=>({state:String(s),attributes:a});
  const fmt=x=>x.state==='on'?'Open':x.state==='off'?'Closed':x.state+(x.attributes.unit_of_measurement?' '+x.attributes.unit_of_measurement:'');
  const states={'sensor.t':S(38.2,{friendly_name:'Fridge',unit_of_measurement:'\\u00b0F'}),'binary_sensor.closed':S('off'),'binary_sensor.open':S('on')};
  const mk=(cfg,st=states,h={})=>{const e=document.createElement('entity-status-card');document.body.appendChild(e);e.setConfig(cfg);e.hass={states:st,formatEntityState:fmt,...h};return e};
  const q=(e,s)=>e.shadowRoot.querySelector(s);
  const out={};

  let e=mk({entity:'sensor.t'});
  out.minimal={name:q(e,'.name').textContent,state:q(e,'.state').textContent,status:q(e,'.status')===null,icon:q(e,'.icon')!==null};

  e=mk({entity:'sensor.t',status_entity:'binary_sensor.closed'});
  out.inactive={text:q(e,'.status').textContent,color:q(e,'.status').style.color,name:q(e,'.name').style.color,icon:q(e,'.icon').style.color};
  e=mk({entity:'sensor.t',status_entity:'binary_sensor.open'});
  out.active={text:q(e,'.status').textContent,color:q(e,'.status').style.color,name:q(e,'.name').style.color,icon:q(e,'.icon').style.color};

  out.colors=['red','primary','transparent','#ff0000','var(--my-color)'].map(c=>{const x=mk({entity:'sensor.t',status_entity:'binary_sensor.open',active_color:c});return q(x,'.status').style.color});

  e=mk({entity:'sensor.nope'});
  out.missing={name:q(e,'.name').textContent,state:q(e,'.state').textContent,icon:q(e,'.icon').icon};

  e=mk({entity:'sensor.t',name:'Custom',icon:'mdi:bell',status_entity:'binary_sensor.open',active_state:'on',active_text:'Door open',inactive_text:'Door closed'});
  out.overrides={name:q(e,'.name').textContent,icon:q(e,'.icon').icon,status:q(e,'.status').textContent};
  e=mk({entity:'sensor.t',status_entity:'binary_sensor.closed',active_state:'off',active_text:'Door closed',inactive_text:'Door open'});
  out.active_state=q(e,'.status').textContent;

  e=mk({entity:'sensor.t',status_entity:'binary_sensor.open',show_name:false,show_icon:false,show_status:false});
  out.hidden={name:q(e,'.name'),icon:q(e,'.icon'),status:q(e,'.status')};
  e=mk({entity:'sensor.t',show_status:true});
  out.status_needs_entity=q(e,'.status');

  e=mk({entity:'sensor.t'});
  const ev=[];e.addEventListener('hass-more-info',x=>ev.push(x.detail.entityId));
  const card=q(e,'ha-card');card.click();
  card.dispatchEvent(new KeyboardEvent('keydown',{key:'Enter',bubbles:true}));
  card.dispatchEvent(new KeyboardEvent('keydown',{key:' ',bubbles:true}));
  card.dispatchEvent(new KeyboardEvent('keydown',{key:'a',bubbles:true}));
  out.more_info=ev;

  // Only this card's own entities trigger a redraw; the DOM is updated in place.
  e=mk({entity:'sensor.t',status_entity:'binary_sensor.closed'});
  let n=0;const orig=e._update.bind(e);e._update=()=>{n++;orig()};
  const nameEl=q(e,'.name');
  e.hass={states:{...states,'light.other':S('on')},formatEntityState:fmt};
  out.unrelated_updates=n;
  e.hass={states:{...states,'binary_sensor.closed':S('on')},formatEntityState:fmt};
  out.related_updates=n;
  out.in_place=q(e,'.name')===nameEl;
  out.status_after=q(e,'.status').textContent;

  e=mk({entity:'sensor.t'},states,{formatEntityState:undefined});
  out.no_formatter=q(e,'.state').textContent;

  e=mk({entity:'sensor.t',height:'',padding:'   '});
  const css=q(e,'style').textContent;
  out.css_fallback=[css.includes('height: 97px'),css.includes('padding: 10px 8px')];
  e=mk({entity:'sensor.t',height:'120px',state_font_size:'40px'});
  const css2=q(e,'style').textContent;
  out.css_custom=[css2.includes('height: 120px'),css2.includes('font-size: 40px')];

  try{document.createElement('entity-status-card').setConfig({})}catch(x){out.error=x.message}
  return out}"""


def check(res, errs):
    failures = []

    def eq(name, got, want):
        if got != want:
            failures.append(f"{name}: got {got!r}, want {want!r}")

    eq("minimal", res["minimal"], {"name": "Fridge", "state": "38.2 °F", "status": True, "icon": True})
    eq("inactive status", res["inactive"], {"text": "Inactive", "color": "var(--success-color)", "name": "var(--secondary-text-color)", "icon": "var(--state-icon-color)"})
    eq("active status", res["active"], {"text": "Active", "color": "var(--error-color)", "name": "var(--error-color)", "icon": "var(--error-color)"})
    eq("color names", res["colors"], ["var(--red-color)", "var(--primary-color)", "transparent", "rgb(255, 0, 0)", "var(--my-color)"])
    eq("missing entity", res["missing"], {"name": "sensor.nope", "state": "—", "icon": "mdi:information-outline"})
    eq("overrides", res["overrides"], {"name": "Custom", "icon": "mdi:bell", "status": "Door open"})
    eq("active_state", res["active_state"], "Door closed")
    eq("hidden parts", res["hidden"], {"name": None, "icon": None, "status": None})
    eq("status needs an entity", res["status_needs_entity"], None)
    eq("more-info on click, Enter and Space only", res["more_info"], ["sensor.t"] * 3)
    eq("no redraw for unrelated entities", res["unrelated_updates"], 0)
    eq("redraw for the card's entities", res["related_updates"], 1)
    eq("updated in place", res["in_place"], True)
    eq("status after update", res["status_after"], "Active")
    eq("state without the formatter", res["no_formatter"], "38.2 °F")
    eq("css fallbacks", res["css_fallback"], [True, True])
    eq("css custom values", res["css_custom"], [True, True])
    eq("config error", res["error"], "entity-status-card: 'entity' is required.")
    eq("page errors", errs, [])
    return failures


async def main():
    async with async_playwright() as p:
        browser = await p.chromium.launch()
        page = await browser.new_page()
        errs = []
        page.on("pageerror", lambda e: errs.append(str(e)))
        page.on("console", lambda m: errs.append(m.text) if m.type in ("error", "warning") else None)
        await page.route("http://x.test/", lambda r: r.fulfill(body=HTML, content_type="text/html"))
        await page.goto("http://x.test/")
        await page.add_script_tag(content=JS)
        res = await page.evaluate(EVALUATE)
        await browser.close()
    failures = check(res, errs)
    for f in failures:
        print("FAIL", f)
    print("OK" if not failures else f"{len(failures)} failure(s)")
    return 1 if failures else 0


sys.exit(asyncio.run(main()))
