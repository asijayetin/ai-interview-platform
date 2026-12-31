import test from "node:test";
import assert from "node:assert/strict";
import {createServer} from "vite";
import React from "react";
import {renderToString} from "react-dom/server";
import {fileURLToPath} from "node:url";

test("learning and career pages render their initial states",async()=>{
  const storage={getItem:()=>null,setItem:()=>{},removeItem:()=>{}};
  globalThis.sessionStorage=storage;
  globalThis.localStorage=storage;
  const vite=await createServer({root:fileURLToPath(new URL("../",import.meta.url)),configFile:false,server:{middlewareMode:true},appType:"custom"});
  try{
    const pages=[
      ["StudyLibrary",{}],["StudyLibrary",{mode:"daily"}],["StudyLibrary",{mode:"hr"}],
      ["FlashcardDecks",{}],["AssessmentStudio",{}],["PlacementPractice",{}],
      ["PreparationCollections",{}],["PreparationCollections",{company:true}],
      ["CareerJobs",{page:"jobs"}],["CareerJobs",{page:"applications"}],
      ["SkillIntelligence",{}],...["career-profile","achievements","leaderboard","star-stories","career-goals"].map(page=>["GrowthWorkspace",{page}])
    ];
    for(const [name,props] of pages){
      const {default:Page}=await vite.ssrLoadModule("/src/"+name+".jsx");
      assert.ok(renderToString(React.createElement(Page,{...props,onNavigate:()=>{}})).length>0,name);
    }
  }finally{await vite.close();delete globalThis.sessionStorage;delete globalThis.localStorage;}
});
