import {test,expect} from '@playwright/test';
import {pathToFileURL} from 'node:url';import {resolve} from 'node:path';
const url=pathToFileURL(resolve('dist/demo.html')).href;
test('mobile dashboard, simulated ring and precise finding',async({page})=>{
 await page.goto(url);await expect(page.getByRole('heading',{name:'Your sticker'})).toBeVisible();
 expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
 await expect(page.getByText('Connected — simulated',{exact:true})).toBeVisible();
 await expect(page.getByText('Battery 82% — simulated')).toBeVisible();
 await page.getByRole('button',{name:'Ring sticker'}).click();await expect(page.getByRole('button',{name:'Stop ringing'})).toBeVisible();
 await page.getByRole('button',{name:'Stop ringing'}).click();
 await page.getByRole('button',{name:'Find precisely'}).click();
 await expect(page.getByText('≈ 3.2')).toBeVisible();await expect(page.locator('.distance-pill')).toHaveText('Simulated distance');
 await page.getByRole('button',{name:'Location',exact:true}).click();await expect(page.getByText('No real GPS data yet')).toBeVisible();await expect(page.getByText('Last known — simulated')).toBeVisible();
});
test('lab controls, obstruction, lost and low battery, and log',async({page})=>{
 await page.goto(url);await page.getByRole('button',{name:'Lab',exact:true}).click();
 await expect(page.getByText('Simulation only',{exact:true})).toBeVisible();
 await page.getByRole('button',{name:'Lost',exact:true}).click();await expect(page.getByText('Out of range — simulated')).toBeVisible();
 await page.getByRole('button',{name:'Near',exact:true}).click();await expect(page.getByText('Connected — simulated')).toBeVisible();
 await page.getByRole('button',{name:'Low battery',exact:true}).click();await expect(page.locator('.lab-readouts')).toContainText('10%');
 await page.locator('#distance').fill('15');await page.locator('#obstruction').fill('100');await expect(page.getByText('Out of range — simulated')).toBeVisible();
 await page.getByRole('button',{name:'Reset',exact:true}).click();await expect(page.locator('.lab-readouts')).toContainText('82%');
 await page.getByRole('switch',{name:'Virtual connection'}).click();await expect(page.getByText('Not paired — simulated')).toBeVisible();
});
test('hardware mode is separate and theme can toggle',async({page})=>{
 await page.goto(url);await page.getByRole('button',{name:'Switch to light theme'}).click();await expect(page.locator('html')).toHaveAttribute('data-theme','light');
 await page.getByRole('button',{name:'Switch to dark theme'}).click();await expect(page.locator('html')).toHaveAttribute('data-theme','dark');
 await page.getByRole('button',{name:'Switch tracker mode'}).click();await page.getByRole('button',{name:'Hardware Bluetooth'}).click();
 await expect(page.getByText('Experimental hardware mode')).toBeVisible();await expect(page.getByText('Battery unavailable',{exact:true})).toBeVisible();
 await page.getByRole('button',{name:'Find',exact:true}).click();await expect(page.getByText('No UWB ranging')).toBeVisible();
 await page.getByRole('button',{name:'Lab',exact:true}).click();await expect(page.getByText('Lab controls unavailable in Hardware mode')).toBeVisible();await expect(page.locator('#distance')).toHaveCount(0);
 await page.getByRole('button',{name:'Switch to Simulation'}).click();await expect(page.getByText('Connected — simulated')).toBeVisible();
});
test('reduced motion stops radar and concept selection changes description',async({page})=>{
 await page.emulateMedia({reducedMotion:'reduce'});await page.goto(url);await page.getByRole('button',{name:'Find precisely'}).click();await expect(page.locator('.radar-ripple').first()).toBeVisible();
 expect(await page.locator('.radar-ripple').first().evaluate(el=>getComputedStyle(el).animationName)).toBe('none');
 await page.getByRole('button',{name:'Home',exact:true}).click();await page.getByRole('button',{name:'Hardware concept'}).click();
 await expect(page.getByText('Concept — not physically validated')).toBeVisible();
 await page.getByRole('button',{name:'Thin battery',exact:true}).click();await expect(page.locator('.layer-info')).toContainText('Capacity and runtime are not yet validated.');
});
