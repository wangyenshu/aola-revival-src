package mmo.play.scene
{
   import flash.display.DisplayObject;
   import flash.display.Sprite;
   import flash.filters.ColorMatrixFilter;
   import flash.geom.Rectangle;
   import flash.system.ApplicationDomain;
   import flash.text.TextField;
   import flash.text.TextFormat;
   import flash.text.TextFormatAlign;
   import flash.utils.getDefinitionByName;
   import mmo.common.bonus.ShowBonusHelper;
   import mmo.framework.comm.SocketClient;
   import mmo.framework.comm.SocketClientEvent;
   import mmo.interfaces.material.MaterialTypes;
   import mmo.loader.layer.LayerManager;
   import mmo.loader.scheduler.ResScheduler;
   import mmo.revival.RUI;

   /**
    * REBUILT stand-in for the month's 天神 panel of 天界十二宫's palaces (bariconpanels/zodiacpanel). That
    * file was put up again each month for the month's 天神, and only its last one is kept (December
    * 2013: 圣古之神•苏恩克, opened in 圣古神殿). The palaces of the other months (火云神殿 … 冰封神殿)
    * open this one: their 天神 (its big picture, peticon<race>_L), its 亚比蛋 for a 蓝宝石 once
    * (MemberExtension 11_12, 11_13 {id: the month}, server zodiac.ts), with the words of the kept panel's
    * tips ("赶快领取…吧！", "充值1个月蓝宝石才可以领取…哦！").
    */
   public class ZodiacGodPanel extends Sprite
   {
      /** The month (0 托尔 … 11 苏恩克): the 天神's name, its egg and its 亚比 (server zodiac.ts GODS). */
      private static const GODS:Array = [["雷神•托尔", 1363, 1365], ["火神•洛基", 1427, 1429], ["怒涛之神•欧比", 1462, 1464],
         ["森罗之神•维达尔", 1497, 1499], ["数码之神•玛尔斯", 1542, 1544], ["格斗之神•伊格斯", 1595, 1597],
         ["毁灭之神•霍尔德", 1628, 1630], ["光明之神•巴尔德", 1658, 1660], ["奥秘之神•瑞里格", 1717, 1719],
         ["极空之神•费尔顿", 1757, 1759], ["冰封之神•艾思诺", 1795, 1797], ["圣古之神•苏恩克", 1813, 1815]];
      private static const CAN_NOT_GET:int = 0, GOT:int = 1, CAN_GET:int = 2;
      private static var current:ZodiacGodPanel;

      private var month:int;
      private var box:Sprite;
      private var word:TextField;
      private var btn:Sprite;

      /** The month's 天神 of a palace room (zodiac3 火云神殿 … zodiac13 圣古神殿), or -1. */
      public static function monthOf(scene:String):int
      {
         var m:Array = /^zodiac(\d+)$/.exec(scene);
         if (m == null) return -1;
         var n:int = int(m[1]);
         return n >= 3 && n <= 13 ? n - 2 : -1;
      }

      public static function show(month:int):void
      {
         if (month < 0 || month >= GODS.length) return;
         if (current != null) current.close();
         current = new ZodiacGodPanel(month);
         LayerManager.getBaseTop().addChild(current);
      }

      public function ZodiacGodPanel(month:int)
      {
         super();
         this.month = month;
         name = "zodiacGodPanel";
         var W:int = 360, H:int = 330;
         addChild(RUI.dim(close));
         box = RUI.panel(W, H, String(GODS[month][0]), close, "zodiacGodClose");
         box.x = (960 - W) / 2;
         box.y = (560 - H) / 2 - 10;
         addChild(box);
         box.addChild(RUI.well(20, 50, W - 40, 180));
         word = RUI.text(14, 0x333333, true, W - 40);
         word.x = 20;
         word.y = 240;
         box.addChild(word);
         btn = RUI.button("领取", take, 110, 32, 0xFFC45A, 0xF07812, "zodiacGodTake");
         btn.x = (W - 110) / 2;
         btn.y = H - 50;
         box.addChild(btn);
         picture(int(GODS[month][2]), new Rectangle(20, 50, W - 40, 180));
         SocketClient.instance.addEventListener("11_12", onState);
         SocketClient.instance.sendXtMessage("MemberExtension", "11_12", {});
      }

      private function picture(race:int, r:Rectangle):void
      {
         var cls:String = "mmo.pet.peticon" + race + "_L";
         var put:Function = function(... a):void
         {
            if (parent == null || !ApplicationDomain.currentDomain.hasDefinition(cls)) return;
            var d:DisplayObject = new (getDefinitionByName(cls) as Class)() as DisplayObject;
            var b:Rectangle = d.getBounds(d);
            var k:Number = Math.min((r.width - 10) / Math.max(1, b.width), (r.height - 10) / Math.max(1, b.height), 1);
            d.scaleX = d.scaleY = k;
            d.x = r.x + (r.width - b.width * k) / 2 - b.left * k;
            d.y = r.y + (r.height - b.height * k) / 2 - b.top * k;
            box.addChildAt(d, box.getChildIndex(word));
         };
         if (ApplicationDomain.currentDomain.hasDefinition(cls)) put();
         else ResScheduler.getResource("peticon/peticon" + race, put, cls, function(e:* = null):void {});
      }

      private function onState(e:SocketClientEvent):void
      {
         SocketClient.instance.removeEventListener("11_12", onState);
         var states:Array = String(e.params.res || "").split(",");
         state(int(states[month]));
      }

      private function state(s:int):void
      {
         var god:String = String(GODS[month][0]);
         word.text = s == CAN_GET ? "赶快领取" + god + "吧！" : s == CAN_NOT_GET ? "充值1个月蓝宝石才可以领取" + god + "哦！" : "";
         word.setTextFormat(new TextFormat(null, null, null, null, null, null, null, null, TextFormatAlign.CENTER));
         var on:Boolean = s == CAN_GET;
         btn.mouseEnabled = btn.mouseChildren = on;
         btn.filters = on ? [] : [new ColorMatrixFilter([0.3, 0.59, 0.11, 0, 0, 0.3, 0.59, 0.11, 0, 0, 0.3, 0.59, 0.11, 0, 0, 0, 0, 0, 1, 0])];
         if (s == GOT) btn.visible = false;
      }

      private function take():void
      {
         btn.mouseEnabled = btn.mouseChildren = false;
         SocketClient.instance.addEventListener("11_13", onTaken);
         SocketClient.instance.sendXtMessage("MemberExtension", "11_13", {id: month});
      }

      private function onTaken(e:SocketClientEvent):void
      {
         SocketClient.instance.removeEventListener("11_13", onTaken);
         if (!e.params.res)
         {
            btn.mouseEnabled = btn.mouseChildren = true;
            return;
         }
         state(GOT);
         ShowBonusHelper.showBonus([{type: MaterialTypes.PET_BOSSEGG, id: int(GODS[month][1]), num: 1}], null);
      }

      private function close():void
      {
         SocketClient.instance.removeEventListener("11_12", onState);
         SocketClient.instance.removeEventListener("11_13", onTaken);
         if (parent) parent.removeChild(this);
         if (current == this) current = null;
      }
   }
}
