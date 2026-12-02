package mmo.task140
{
   import flash.display.DisplayObject;
   import flash.display.DisplayObjectContainer;
   import flash.display.Graphics;
   import flash.display.Sprite;
   import flash.events.Event;
   import flash.filters.GlowFilter;
   import flash.geom.Rectangle;
   import mmo.framework.comm.RobotClient;
   import mmo.interfaces.ServiceContainer;
   import mmo.interfaces.catalog.BuyMaterialInfo;
   import mmo.interfaces.catalog.IBuyMaterial;
   import mmo.interfaces.material.item.IItemService;
   import mmo.interfaces.material.item.UserItem;
   import mmo.revival.RComic;
   import mmo.revival.task.TaskScript;

   /**
    * REBUILT taskext/task140 (version 130117): 贝鲁特博士的指导. The 2013
    * script is lost (the copy under its URL teaches healing instead). The
    * steps are those of the task panel taskpanel/tp140 and the era copy
    * scenes, which point the way while they are being done (sciencecopy: to
    * 亚比研究中心 for 142/144, to HELLO学院 for 146/147; starlandcopy and
    * toolshopcopy: to 米娜 for 143); 米娜's "买亚比球就来找我吧！" and the
    * catching hint are from the screenshots of the December 2011
    * walkthrough; HELLO's words about the experience it hands out are those
    * of 4399's video 奥拉新手&勇气勋章 (video_5527, the newbie quest of 2011,
    * where HELLO says them as it is given); 贝鲁特 greets with his own line of
    * the 2013 data (task/tasknpcdefine) and the quest's button; where no
    * screenshot or video shows a line, HELLO says the task panel's text with
    * 好的。 Era film: task152res_hellouse0–2 (what the HELLO can do).
    *
    *   142  亚比研究中心 (yabistudy, standing in for yabistudycopy): 贝鲁特
    *   143  道具店 copy: buy 5 普通亚比球 from 米娜
    *   144  贝鲁特 teaches catching
    *   145  艾夕区 冰河瀑布 (aixiscene2): catch a 朵朵兔
    *   146  HELLO学院 copy: 普伦博士 gives the HELLO (RobotClient.addRobot)
    *   147  普伦博士 shows what the HELLO can do; back to 麦哲伦 (task 150)
    */
   public class Task140Initialler extends TaskScript
   {
      /** 贝鲁特's place in the 亚比研究中心 (he has none in the later NPC data). */
      private static const BEIRUT:Array = [11, 1, 300, 330];
      private static const DUODUOTU:int = 10;
      private static const BALL:int = 32;
      private var arrow:DisplayObject;

      public function Task140Initialler()
      {
         super(140);
      }

      override public function init():void
      {
         onFightEnd(fightEnded);
         super.init();
      }

      override public function dispose():void
      {
         if (arrow && arrow.parent) arrow.parent.removeChild(arrow);
         arrow = null;
         super.dispose();
      }

      override protected function refresh():void
      {
         var s:String = scene;
         // 米娜 sells 亚比球 again while the 朵朵兔 is still to be caught (144, 145): a player who bought too few, or
         // threw them all, is not stuck (RECONSTRUCTED: the copy scenes of 2011 kept no shop of their own).
         if ((step == 144 || step == 145) && (s == "toolshopcopy" || s == "toolshop")) minaSells(s);
         switch (step)
         {
            case 142:
               if (s == "yabistudy") beirut("142", <config>
                     <context npcId="11" iconId="1" str="亚比的潜力无穷大，只有方法得当，可以引发奇迹。">
                        <choice str="贝鲁特博士的指导">
                           <context npcId="1" str="到流星购物街，找道具店的米娜，购买5个亚比球吧！">
                              <choice str="好的。" taskId="142" nextScene="starlandcopy"/>
                           </context>
                        </choice>
                     </context>
                  </config>);
               break;
            case 143:
               if (s == "toolshopcopy" || s == "toolshop") minaSells(s);
               break;
            case 144:
               if (s == "yabistudy") beirut("144", <config>
                     <context npcId="11" iconId="1" str="亚比的潜力无穷大，只有方法得当，可以引发奇迹。">
                        <choice str="贝鲁特博士的指导">
                           <context npcId="1" str="到异空间的艾夕区捕捉一只朵朵兔吧！如果实在捉不到，就请教一下贝鲁特吧！">
                              <choice str="好的。" taskId="144"/>
                           </context>
                        </choice>
                     </context>
                  </config>);
               break;
            case 145:
               if (s == "yabistudy") beirut("145", <config>
                     <context npcId="1" str="到异空间的艾夕区捕捉一只朵朵兔吧！如果实在捉不到，就请教一下贝鲁特吧！">
                        <choice str="好的。" nextScene="aixiscene2"/>
                     </context>
                  </config>);
               else if (s == "aixiscene2")
               {
                  sayOnce("145hint", 1, <config>
                        <context npcId="1" str="朵朵兔很容易捕捉，扔扔亚比球就可以！点它一下就能开始战斗，先打掉它一些体力再捕捉吧。">
                           <choice str="好的。"/>
                        </context>
                     </config>);
                  pointAtDuoduotu(20);
               }
               break;
            case 146:
               if (s == "helloschoolcopy" || s == "helloschool") prof("146", s, <config>
                     <context npcId="1" str="去科学院的HELLO学院看看普伦博士想要教给你些什么吧！">
                        <choice str="好的。" action="t146_hello"/>
                     </context>
                  </config>);
               else if (s == "aixiscene2") sayOnce("146go", 1, <config>
                     <context npcId="1" str="去科学院的HELLO学院看看普伦博士想要教给你些什么吧！">
                        <choice str="好的。" nextScene="sciencecopy"/>
                     </context>
                  </config>);
               break;
            case 147:
               if (s == "helloschoolcopy" || s == "helloschool") prof("147", s, <config>
                     <context npcId="1" str="主人，我们获得了很多奖励和经验哦！经验可以使亚比变得更加强大。">
                        <choice str="原来亚比是依靠经验来成长的呀！">
                           <context npcId="1" str="对！快按照箭头指示，点击我来给亚比分配经验吧！">
                              <choice str="好！我来试试看是不是真的这么厉害！" action="t147_comic"/>
                           </context>
                        </choice>
                     </context>
                  </config>);
               break;
         }
      }

      private function beirut(key:String, xml:XML):void
      {
         addNpc(BEIRUT[0], BEIRUT[1], BEIRUT[2], BEIRUT[3]);
         setTalk(11, xml);
         delay(600, function():void { sayOnce(key, 11, xml); });
      }

      /** 普伦博士: the newbie copy NPC 300 in helloschoolcopy, the NPC 14 in helloschool. */
      private function prof(key:String, s:String, xml:XML):void
      {
         var id:int = s == "helloschoolcopy" ? 300 : 14;
         // 普伦博士's own lines take his id; HELLO's (npcId 1) stay.
         for each (var c:XML in xml..context) if (String(c.@npcId) != "1") c.@npcId = id;
         setTalk(id, xml);
         delay(600, function():void { sayOnce(key, id, xml); });
      }

      override protected function onAction(a:String):void
      {
         switch (a)
         {
            case "t143_buy":
               buyBalls();
               break;
            case "t146_hello":
               RobotClient.instance.addRobot();
               delay(400, function():void { finish(146); });
               break;
            case "t147_comic":
               var c:int = color();
               var id:int = scene == "helloschoolcopy" ? 300 : 14;
               RComic.play("taskres/task152res_hellouse" + c, "mmo.task152.HelloUseMc" + c, function():void
               {
                  say(id, <config>
                        <context npcId="1" str="主人，你已经学会给亚比分配经验咯！我们快去找司令官麦哲伦复命吧！">
                           <choice str="好啊！！我们出发咯！" taskId="147" nextScene="maintown2"/>
                        </context>
                     </config>);
               });
               break;
         }
      }

      private function ballsOwned():int
      {
         try
         {
            var items:IItemService = ServiceContainer.getService(IItemService) as IItemService;
            var u:UserItem = items ? items.getMyItemById(BALL) : null;
            return u ? u.quantity : 0;
         }
         catch (e:Error) {}
         return 0;
      }

      /** 米娜's offer of 亚比球 (her line of the December 2011 walkthrough), as often as the player likes. */
      private function minaSells(s:String):void
      {
         var mina:int = s == "toolshopcopy" ? 301 : 3;
         var x:XML = <config>
               <context npcId="301" str="买亚比球就来找我吧！">
                  <choice str="好的。" action="t143_buy"/>
               </context>
            </config>;
         x.context.@npcId = mina;
         setTalk(mina, x);
      }

      private function buyBalls():void
      {
         var mina:int = scene == "toolshopcopy" ? 301 : 3;
         var done:Function = function():void
         {
            say(mina, <config>
                  <context npcId="1" str="买完亚比球，就去亚比研究中心找贝鲁特吧！">
                     <choice str="好的。" taskId="143" nextScene="sciencecopy"/>
                  </context>
               </config>);
         };
         // At 143 the step is done once 5 are had; later (144, 145) she sells 5 more each time.
         var buying:Boolean = step == 143;
         if (buying && ballsOwned() >= 5)
         {
            done();
            return;
         }
         ServiceContainer.instance.tryGetBuyMaterialService(2, function(svc:IBuyMaterial, o:Object):void
         {
            svc.logSourceKey("task143");
            svc.buy(new BuyMaterialInfo(2, BALL, 5, 1), function(ok:Boolean):void
            {
               if (ok && buying) done();
               else if (ok) minaSells(scene);
            });
         });
      }

      /**
       * A red arrow bobbing over a wild 朵朵兔, once one stands in the scene
       * (drawn after the arrow of the era film task145res_petinscene, whose
       * own 亚比 is another one).
       */
      private function pointAtDuoduotu(tries:int):void
      {
         if (arrow != null && arrow.parent != null) return;
         var pet:DisplayObjectContainer = wildPet(DUODUOTU) as DisplayObjectContainer;
         if (pet == null)
         {
            if (tries > 0) delay(1000, function():void { pointAtDuoduotu(tries - 1); });
            return;
         }
         var a:Sprite = new Sprite();
         a.mouseEnabled = a.mouseChildren = false;
         var g:Graphics = a.graphics;
         g.lineStyle(3, 0xFFFFFF);
         g.beginFill(0xE8251E);
         g.moveTo(-8, -30); g.lineTo(8, -30); g.lineTo(8, -14); g.lineTo(16, -14); g.lineTo(0, 0); g.lineTo(-16, -14); g.lineTo(-8, -14); g.lineTo(-8, -30);
         g.endFill();
         a.filters = [new GlowFilter(0x8A0000, 0.8, 4, 4, 2)];
         var top:Number = topOf(pet, a);
         a.y = top - 8;
         var t:int = 0;
         a.addEventListener(Event.ENTER_FRAME, function(e:Event):void
         {
            t++;
            // The 亚比's art may come later (or its stand-in): follow its top.
            if (t % 12 == 0) top = topOf(pet, a);
            a.y = top - 8 - Math.abs(Math.sin(t / 5)) * 10;
         });
         pet.addChild(a);
         arrow = a;
      }

      /** The top of what the 亚比 shows, leaving out the arrow itself. */
      private static function topOf(pet:DisplayObjectContainer, arrow:DisplayObject):Number
      {
         var top:Number = 0;
         for (var i:int = 0; i < pet.numChildren; i++)
         {
            var c:DisplayObject = pet.getChildAt(i);
            if (c == arrow || !c.visible) continue;
            var b:Rectangle = c.getBounds(pet);
            if (b.height > 0 && b.top < top) top = b.top;
         }
         return top;
      }

      private function fightEnded(r:Object):void
      {
         if (step != 145) return;
         if (r.isCatched && int(r.raceId) == DUODUOTU)
         {
            if (arrow && arrow.parent) arrow.parent.removeChild(arrow);
            arrow = null;
            finish(145);
         }
         else delay(1500, function():void { pointAtDuoduotu(5); });
      }
   }
}
