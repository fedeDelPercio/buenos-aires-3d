import {chromium} from 'playwright'
import {pathToFileURL} from 'node:url'
const b=await chromium.launch({channel:'chrome',headless:true})
try{
const page=await b.newPage({viewport:{width:1440,height:810}})
const errors=[]
page.on('pageerror',e=>errors.push(e.message))
await page.goto(pathToFileURL('Buenos Aires.html').href+'#jugar')
await page.waitForSelector('#loading',{state:'detached'})
await page.waitForTimeout(1200)
await page.screenshot({path:'qa/qa-listo.jpg',quality:92})
await page.keyboard.down('w')
await page.waitForTimeout(1300)
await page.keyboard.up('w')
await page.keyboard.press('3')
await page.waitForFunction(()=>document.querySelector('#interact').textContent.includes('Güerrín'),null,{timeout:4000})
console.log(await page.locator('#interact').textContent(),errors)
}finally{await b.close()}
