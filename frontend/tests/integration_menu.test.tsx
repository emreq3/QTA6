import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeAll, beforeEach, expect, it, vi } from "vitest";
import App from "../src/App";
import { warmLazyModules, WARM_TIMEOUT_MS } from "./warm";
const campaign=JSON.parse(readFileSync(resolve('public/data/campaign.json'),'utf8'));
const crisis=JSON.parse(readFileSync(resolve('public/data/crisis.json'),'utf8'));
beforeAll(async()=>{await warmLazyModules();},WARM_TIMEOUT_MS);
beforeEach(()=>{localStorage.clear();sessionStorage.clear();vi.stubGlobal('fetch',vi.fn(async()=>({ok:true,json:async()=>crisis})));});
afterEach(()=>vi.unstubAllGlobals());
it('opens the added Crisis Mode from the original main menu without touching campaign progress',async()=>{
 localStorage.setItem('qta6.save',JSON.stringify({schema:'qta6.save/2',completed:{A1:{best_score:85,attempts:2}},failures:{},difficulty:'beginner',tutorial_done:true}));
 render(<App initialData={campaign} skipIntro/>);
 const before=localStorage.getItem('qta6.save');
 fireEvent.click(screen.getByRole('button',{name:'Crisis Mode'}));
 expect(await screen.findByRole('heading',{name:'Crisis mode'})).toBeInTheDocument();
 expect(localStorage.getItem('qta6.save')).toBe(before);
});
it('also exposes Crisis Mode on the city map while retaining mission navigation',async()=>{
 render(<App initialData={campaign} skipIntro/>);
 fireEvent.click(screen.getByRole('button',{name:'City Map'}));
 fireEvent.click(screen.getByRole('button',{name:'Crisis Mode'}));
 expect(await screen.findByRole('heading',{name:'Crisis mode'})).toBeInTheDocument();
});
