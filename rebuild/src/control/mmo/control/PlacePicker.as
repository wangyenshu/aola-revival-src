package mmo.control
{
   import flash.display.Sprite;
   import flash.text.TextField;
   import mmo.config.ConfigReader;
   import mmo.revival.RUI;

   /**
    * REVIVAL. The 工具箱's 传送 without typing: the 星系 and 章节 of the game's maps (the town
    * of 奥拉星, 异空间, 风暴星系, 六芒星系 … 天启神界), their places and the rooms each shows, as
    * buttons; the town's places are those of the 30 Nov 2012 world map (tools/data/
    * map-places-2012.json, map/mapguide2012); the later areas (天界十二宫 to 天启神界) have no
    * entry on the 2013 world map and are reached from here. Chinese can not be typed into the
    * Flash field under Ruffle; a pick needs no input method and no browser box.
    */
   public class PlacePicker extends Sprite
   {
      /** group=title:scene,scene;title:scene|group=… */
      private static const GROUPS:String = "奥拉星=指挥中心:maintown2;传送核心:maintown1;极速俱乐部:fastclub;主题公园:themepark;道馆:firetower,woodtower,watertower;光翼联盟:alliance;生态园:ecologicalpark;奥拉广场:starland;HELLO学院:helloschool,science;十字大道:crossroad,loveassociation,library,xianxiazhanguan,kapaidaren;太空港:teambattleoutside;银河商会:employmenttown;蓝宝石要塞:bluesquare,kingepic1,kingepic0;奥拉之树:aolatree;奥拉运动场:gymnasium;战斗星域:spacetimechallenge,spacetimechallenge2,spacetimechallenge3,spacetimechallenge4,spacetimechallenge5,blueaolatree,spacetimechallenge10,spacetimechallenge11,outstandingyabiarena,fightlab;星际圈:interstellar;流星购物街:starshopping,clothesshop,clothesshop2,furnitureshop,furnitureshop2,toolshop,plantpark;亚比研究中心:yabistudy,yabitrain,science,yabiexhibition;星光游乐场:amusementpark;王子密语学院:princecollege,magicclass,miyupavilion,miyuarena,princeroom,miyumagichall;欢乐岛:summerhotspring;百田大剧场:theatre;亚比协会:yabiunion;哈米乐园:starsquare,cubemansion,mazecube;快乐方舟:happyark;梦剧场:dreamhouse;实战特训场:actualcombat;飞碟美食塔:restaurant,restaurant2;时空隧道:spacetime,spacetimefb1,spacetimefb2,spacetimeboss;黑星堡垒:arenaexterior,viparena1,viparena2,viparena3,viparena4,viparena5,viparena6,viparena7;潜能试练之塔:ptower1,ptower2,ptower3|异空间=艾夕区:aixiscene1,aixiscene2,aixiscene3,aixiscene4,aixiscene5,aixiscene6;索里德区:suolide,suolide1,suolide2,suolide3,suolide4,suolide5,suolide6;思伍德区:siwude1,siwude2,siwude3,siwude4,siwude6,siwude5;沃尔特区:woerte1,woerte2,woerte3,woerte4;费尔区:feier1,feier2,feier3,feier4,volcano;比特区:bite1,bite2,bite3,bite4;海文花园:haiwen1,haiwen2,haiwen3,haiwen4,haiwen5;雷鸣大陆:leiming1,leiming2,leiming3,leiming4;艺术之都:yishuzhidu1,yishuzhidu2,yishuzhidu3,yishuzhidu4,yishuzhidu5,aquarium,yishuzhidu6;发明岛:inventisland1,inventisland2,inventisland3,inventisland4,inventisland5;上古神殿:temple1,temple2,temple3,temple4,temple5,temple6,temple7,temple8,temple9,temple10,temple11,temple12,temple13,temple14,temple15,temple16,temple17,temple18|达斯特要塞=奥拉大战遗址:aolafight1,aolafight2,aolafight3,aolafight4,aolafight5,aolafight6,aolafight7;要塞迷宫:aolafight8,aolafight9;要塞核心:aolafight10|风暴星系=上古神殿:temple1,temple2,temple3,temple4,temple5,temple6,temple7,temple8,temple9,temple10,temple11,temple12,temple13,temple14,temple15,temple16,temple17,temple18;斗魂空间:fightspace1,fightspace2,fightspace3,waterhole;巨人山脉:giantcordillera1,giantcordillera2,giantcordillera3,giantcordillera4,giantcordillera5,giantcordillera6;蔓藤峡谷:mantenxiagu1,mantenxiagu2,mantenxiagu3;星云海洋:starsea1,starsea2,starsea3;钻石岛:diamondisland1,diamondisland2,diamondisland3,diamondisland4;幽暗冥州:choicetemple,youanmingzhou1,youanmingzhou2,youanmingzhou3,youanmingzhou4,youanmingzhou5,thinktowerofwater,thinktoweroffire,thinktowerofice,thinktowerofthunder,thinktowerofthink,thinktowerofnian;虚无空间:emptyspace1,emptyspace2|六芒星系=美食之星:catestar1,catestar2,catestar3,catestar4;独角之星:unicornstar1,unicornstar2,unicornstar3,unicornstar4,unicornstar5;童话之星:fairytalestar1,fairytalestar2,fairytalestar3,fairytalestar4;魔术之星:magicstar1,magicstar2,magicstar3;海枯之星:haikustar1,haikustar2,haikustar3,haikustar4;冰雪之星:bingxuestar1,bingxuestar2,bingxuestar3,bingxuestar4;六芒神殿:hexagrampalace1,hexagrampalace2,hexagrampalace3,hexagrampalace4|诺亚星系=雅克星:yakestar1,yakestar2,yakestar3,yakestar4;糖果星:candystar1,candystar2,candystar3,candystar4;风车谷:windmillstar1,windmillstar2,windmillstar3,windmillstar4;时钟之域:clockstar1,clockstar2,clockstar3,clockstar4;骑士王国:knightstar1,knightstar2,knightstar3,knightstar4;尖叫游乐园:screampark1,screampark2,screampark3,screampark4;音乐之都:musicstar1,musicstar2,musicstar3,musicstar4;白灵圣殿:bailingstar1,bailingstar2,bailingstar3,bailingstar4|米洛奇号冒险=冒险基地:skycity1;天空之城:skycity2;火山小镇:skycity3;海底世界:skycity4;上古神殿:temple1,temple2,temple3,temple4,temple5,temple6,temple7,temple8,temple9,temple10,temple11,temple12,temple13,temple14,temple15,temple16,temple17,temple18|幻龙星系=云端王国:cloudstar1,cloudstar2,cloudstar3,cloudstar4,cloudstar5,cloudstar6;大地迷城:mysticearth1,mysticearth2,mysticearth3,mysticearth4;海洋幻境:mysticocean1,mysticocean2,mysticocean3,mysticocean4,mysticocean5;白夜山:whitenight0,whitenight1,whitenight2,whitenight3|幻灵之域=炼火道馆:huanyan;惊雷道馆:huanlei;御水道馆:huanliu;命运道馆:huanming;光明道馆:huanguang;终极道馆:huanfinal|M7星云=古代遗迹:msevenstar1;龙族圣殿:msevenstar2;黑暗星穴:msevenstar3;深渊之门:msevenstar4;深渊魔域:msevenstar5;浮岛废墟:msevenstar6|龙族远征军=奥拉广场:starland;古代遗迹:msevenstar1|天界十二宫=天界十二宫:zodiac0,zodiac1,zodiac3,zodiac4,zodiac5,zodiac6,zodiac7,zodiac8,zodiac9,zodiac10,zodiac11,zodiac12,zodiac13|炫光王国=炫光森林:zodiac2|星辉之城=星辉之城:starshinecity0,starshinecity1,starshinecity2,starshinecity3,starshinecity4,starshinecity5|魔戒迷境=魔戒密林:magicringforest0;双塔奇兵:magicringforest1,magicringforest2,magicringforest3;魔境仙踪:magicringforest4,magicringforest5;魔戒邪灵:magicringforest6,magicringforest7,magicringforest8|麻吉号=麻吉号:majicorsair0,majicorsair1,majicorsair2,majicorsair3,majicorsair4|亚希国=亚希国:holysword0,holysword1,holysword2,holysword3|神兵浮岛=神兵浮岛:godice0,godice1,godice2,godice3,godice4|六龙星系=新英雄王战域:newheroking0,newheroking1,newheroking2;幻象孤岛:newheroking3,newheroking4,newheroking5;时空竞赛:newheroking6,newheroking7,newheroking8;光之大陆:newheroking10,newheroking11,newheroking12,newheroking9;冰翼禁地:newheroking13,newheroking14,newheroking15,newheroking16,newheroking17,newheroking18|黑翼社=黑翼社:xielunyan4,xielunyan5,xielunyan,xielunyan1,xielunyan2,xielunyan3|双生王国=双生王国:twinkingdom1,twinkingdom2,twinkingdom3,twinkingdom4|光翼联盟=光翼联盟:alliance|加比星=光翼传说:jiabistar1,jiabistar2,jiabistar3,jiabistar4|未来星系=时空要塞:macross1,macross2,macross3,macross4,macross5,macross6,macross7,macross8;云空之国:holyarea1,holyarea2,holyarea3,holyarea4,holyarea5;深海秘境:deepsea0,deepsea1,deepsea2,deepsea3;月骑谷:moonrider0,moonrider1,moonrider2,moonrider3;满月湾:fullmoonrider0,fullmoonrider1,fullmoonrider2,fullmoonrider3|天启神界=天启七星:apocsevenstar;天启战场:apocbattlefield;伏天之城:apocalypse0,apocalypse1,apocalypse2,apocalypse3,apocalypse4,apocalypse5,apocalypse6,apocalypse7,apocalypse8,apocalypse9,apocalypse10,apocalypse11,apocalypse12;天启之心:apocalypseheart0,apocalypseheart1,apocalypseheart2,apocalypseheart3|契约骑士=月骑谷:moonrider0,moonrider1,moonrider2,moonrider3;满月湾:fullmoonrider0,fullmoonrider1,fullmoonrider2,fullmoonrider3|卡尔夫星=卡尔夫:princestar1,princestar2,princestar3,princestar4,princestar5,princestar6,princestar7,princestar8,princestar9,princestar10,princestar11,princestar12,princestar13|三国战场=三国战场:fightkingwar1,fightkingwar2,fightkingwar3,fightkingwar4,fightkingwar5,fightkingwar6,fightkingwar7,fightkingwar9|节日活动=伢牙乐大庙会:templefair;泡泡街:hubblebubblestreet1,hubblebubblestreet2;雪球大战:snowwar;智乐馆:zhileguan;狂欢街:youleyuan;酸牛奶乐园:milkpark;下水道迷宫:sewermaze1,sewermaze2,sewermaze3;异空间宝藏:yispace1,yispace2;生肖乐园:constellationpark;圣诞城堡:christmashouse1,christmashouse2,christmashouse3;许愿袜子:snowhose;天极宝藏洞:preciouscavesc;荒之雪原:snowland;主题公园:memory1,memory2,memory3,memory4,memory5,memory6,memory7,outprinteden";

      private static const W:int = 438;
      private static const H:int = 330;

      private var onPick:Function;
      private var page:Sprite;

      public function PlacePicker(onPick:Function, onClose:Function)
      {
         super();
         this.onPick = onPick;
         graphics.beginFill(0xEAF6FF, 1);
         graphics.lineStyle(2, 0x5AA8E0);
         graphics.drawRoundRect(0, 0, W, H, 16, 16);
         graphics.endFill();
         var close:Sprite = RUI.smallButton("×", onClose, 28, 22, "pickerClose");
         close.x = W - 36;
         close.y = 6;
         addChild(close);
         showPlaces();
      }

      private static function groups():Array
      {
         var out:Array = [];
         for each (var g:String in GROUPS.split("|"))
         {
            var i:int = g.indexOf("=");
            var places:Array = [];
            for each (var p:String in g.substr(i + 1).split(";"))
            {
               var j:int = p.indexOf(":");
               places.push({title: p.substr(0, j), scenes: p.substr(j + 1).split(",")});
            }
            out.push({title: g.substr(0, i), places: places});
         }
         return out;
      }

      /** The first room of the place, group or room whose name is q (or holds it): the toolbox's 输入地图名. */
      public static function sceneByTitle(q:String):String
      {
         var hit:String = null;
         for each (var g:Object in groups())
         {
            if (g.title == q && g.places.length) return g.places[0].scenes[0];
            for each (var p:Object in g.places)
            {
               if (p.title == q) return p.scenes[0];
               if (hit == null && String(p.title).indexOf(q) >= 0) hit = p.scenes[0];
            }
            if (hit == null && String(g.title).indexOf(q) >= 0 && g.places.length) hit = g.places[0].scenes[0];
         }
         return hit;
      }

      private static function places():Array
      {
         var out:Array = [];
         for each (var g:Object in groups()) out = out.concat(g.places);
         return out;
      }

      private function fresh(title:String):void
      {
         if (page != null) removeChild(page);
         page = new Sprite();
         addChildAt(page, 0);
         var t:TextField = RUI.text(14, RUI.BLUE, true);
         t.text = title;
         t.x = 14;
         t.y = 8;
         page.addChild(t);
      }

      private function showPlaces():void
      {
         fresh("选一个星系");
         var all:Array = groups();
         var cols:int = 4;
         for (var i:int = 0; i < all.length; i++)
         {
            var g:Object = all[i];
            var b:Sprite = RUI.button(g.title, groupClick(g), 100, 22, 0x8ED0FA, 0x3C96DC, "pickGroup" + i);
            b.x = 14 + (i % cols) * 104;
            b.y = 38 + int(i / cols) * 26;
            page.addChild(b);
         }
         var more:Sprite = RUI.button("其他场景", function():void { showOthers(0); }, 100, 22, 0xFFC45A, 0xF07812, "pickMore");
         more.x = 14 + (all.length % cols) * 104;
         more.y = 38 + int(all.length / cols) * 26;
         page.addChild(more);
      }

      private function groupClick(g:Object):Function
      {
         return function():void { showGroup(g); };
      }

      private function showGroup(g:Object):void
      {
         fresh(g.title);
         var cols:int = 5;
         for (var i:int = 0; i < g.places.length; i++)
         {
            var p:Object = g.places[i];
            var b:Sprite = RUI.button(p.title, placeClick(p, g), 80, 20, 0x8ED0FA, 0x3C96DC, "pickPlace" + i);
            b.x = 12 + (i % cols) * 84;
            b.y = 36 + int(i / cols) * 22;
            page.addChild(b);
         }
         var back:Sprite = RUI.button("返回", showPlaces, 70, 24, 0x6CC0F5, 0x2E86D6, "pickBack");
         back.x = 14;
         back.y = H - 34;
         page.addChild(back);
      }

      private static const PER_PAGE:int = 24;

      /**
       * Every other room of config.xml with a name and a picture of its own
       * (not the mini games), those the map's places do not list, page by page.
       */
      private static function others():Array
      {
         var listed:Object = {};
         for each (var p:Object in places()) for each (var n:String in p.scenes) listed[n] = true;
         var out:Array = [];
         var seen:Object = {};
         try
         {
            for each (var r:XML in ConfigReader.instance.xmlDocument..r)
            {
               var nm:String = String(r.@nm), desc:String = String(r.@desc);
               if (!nm || !desc || !String(r.@swf) || String(r.@game) == "1" || listed[nm] || seen[nm]) continue;
               // The 沙盒's room shows a 关卡 pack's rooms: it is entered from the 沙盒 panel.
               if (nm == SandboxRun.ROOM) continue;
               // The config's placeholders of rooms never drawn (大场景1, xx之塔).
               if (/^大场景\d*$|xx/i.test(desc)) continue;
               seen[nm] = true;
               out.push({nm: nm, desc: desc});
            }
         }
         catch (e:Error) {}
         // Rooms of the same name (the 夺牌竞技场 of each level) numbered in turn.
         var count:Object = {}, nth:Object = {};
         for each (var o:Object in out) count[o.desc] = int(count[o.desc]) + 1;
         for each (o in out)
         {
            if (count[o.desc] < 2) continue;
            nth[o.desc] = int(nth[o.desc]) + 1;
            o.desc += nth[o.desc];
         }
         return out;
      }

      private function showOthers(pageNo:int):void
      {
         var all:Array = others();
         var pages:int = Math.max(1, Math.ceil(all.length / PER_PAGE));
         pageNo = Math.max(0, Math.min(pages - 1, pageNo));
         fresh("其他场景（" + (pageNo + 1) + "/" + pages + "）");
         for (var i:int = 0; i < PER_PAGE && pageNo * PER_PAGE + i < all.length; i++)
         {
            var o:Object = all[pageNo * PER_PAGE + i];
            var b:Sprite = RUI.button(o.desc, sceneClick(o.nm), 132, 24, 0xFFC45A, 0xF07812, "pickOther" + i);
            b.x = 14 + (i % 3) * 140;
            b.y = 36 + int(i / 3) * 28;
            page.addChild(b);
         }
         var back:Sprite = RUI.button("返回", showPlaces, 70, 24, 0x6CC0F5, 0x2E86D6, "pickBack");
         back.x = 14;
         back.y = H - 34;
         page.addChild(back);
         var prev:Sprite = RUI.button("上一页", function():void { showOthers(pageNo - 1); }, 70, 24, 0x8ED0FA, 0x3C96DC, "pickPrev");
         prev.x = W - 162;
         prev.y = H - 34;
         page.addChild(prev);
         var next:Sprite = RUI.button("下一页", function():void { showOthers(pageNo + 1); }, 70, 24, 0x8ED0FA, 0x3C96DC, "pickNext");
         next.x = W - 84;
         next.y = H - 34;
         page.addChild(next);
      }

      private function placeClick(p:Object, g:Object):Function
      {
         return function():void
         {
            if (p.scenes.length == 1) onPick(p.scenes[0]);
            else showScenes(p, g);
         };
      }

      private function showScenes(p:Object, g:Object):void
      {
         fresh(p.title);
         var cfg:ConfigReader = ConfigReader.instance;
         var n:int = 0;
         for each (var nm:String in p.scenes)
         {
            var label:String = nm;
            try
            {
               var r:XMLList = cfg.xmlDocument..r.(attribute("nm") == nm);
               if (r.length() > 0 && String(r[0].@desc)) label = String(r[0].@desc);
            }
            catch (e:Error) {}
            var b:Sprite = RUI.button(label, sceneClick(nm), 132, 26, 0xFFC45A, 0xF07812, "pickScene" + n);
            b.x = 14 + (n % 3) * 140;
            b.y = 40 + int(n / 3) * 32;
            page.addChild(b);
            n++;
         }
         var back:Sprite = RUI.button("返回", function():void { showGroup(g); }, 70, 24, 0x6CC0F5, 0x2E86D6, "pickBack");
         back.x = 14;
         back.y = H - 34;
         page.addChild(back);
      }

      private function sceneClick(nm:String):Function
      {
         return function():void { onPick(nm); };
      }
   }
}
