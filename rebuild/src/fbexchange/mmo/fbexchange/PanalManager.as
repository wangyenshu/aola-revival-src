package mmo.fbexchange
{
   import flash.display.DisplayObject;
   import flash.display.SimpleButton;
   import flash.display.Sprite;
   import flash.events.MouseEvent;
   import flash.geom.Rectangle;
   import flash.text.TextField;
   import mmo.common.DisplayUtil;
   import mmo.common.dialog.NewDialog;
   import mmo.common.utils.panel.modaldialog.ModalDialogManager;
   import mmo.common.utils.tips.TipsManager;
   import mmo.framework.comm.SocketClient;
   import mmo.framework.comm.SocketClientEvent;
   import mmo.interfaces.ServiceContainer;
   import mmo.interfaces.material.IMaterialGetPanel;
   import mmo.revival.RLog;

   /**
    * One panel's buttons: the counts of its two 奖章, a button greyed while its 奖章 are too few (or,
    * for clothes, once had), a press sends 57_8 and a success shows what came (MaterialGetPanel).
    *
    * LATER: each panel of 2015 has a box at its top right for a 传说 战术卡 of that year (每日一件,
    * PetCard3Client; exchange ids 401–404), not of 2012. The box (its frame: the smallest part
    * holding the card's button, and what lies within it, put on after it) is hidden.
    */
   public class PanalManager
   {
      internal var item:Array;
      internal var itemObject:Object;
      internal var objName:Array;
      internal var clothesStr:String;
      internal var mainSprite:Sprite;
      internal var isClicking:Boolean = false;
      internal var exchangeMap:ExchangeMap = new ExchangeMap();

      public function PanalManager(panel:Sprite, items:Array, texts:Object, names:Array, clothes:String, later:String)
      {
         super();
         mainSprite = panel;
         item = items;
         itemObject = texts;
         objName = names;
         clothesStr = clothes;
         try { hideLater(later); }
         catch (err:Error) { RLog.error("fbexchange: later box", err); }
         initText();
         (mainSprite.getChildByName("btnClose") as SimpleButton).addEventListener(MouseEvent.CLICK, dialogClose);
         check();
         mainSprite.addEventListener(MouseEvent.CLICK, onExchange);
      }

      private function hideLater(name:String):void
      {
         var book:DisplayObject = mainSprite.getChildByName(name);
         if (book == null) return;
         var b:Rectangle = book.getBounds(mainSprite);
         var frame:DisplayObject = null;
         var area:Number = Number.MAX_VALUE;
         var i:int;
         for (i = 0; i < mainSprite.numChildren; i++)
         {
            var d:DisplayObject = mainSprite.getChildAt(i);
            if (d == book) continue;
            var r:Rectangle = d.getBounds(mainSprite);
            if (r.containsRect(b) && r.width * r.height < area)
            {
               area = r.width * r.height;
               frame = d;
            }
         }
         if (frame == null) return;
         var f:Rectangle = frame.getBounds(mainSprite);
         // The box and its 每日一件 badge, which stands out over its top right corner.
         var box:Rectangle = new Rectangle(f.x - 30, f.y - 30, f.width + 70, f.height + 50);
         for (i = mainSprite.getChildIndex(frame); i < mainSprite.numChildren; i++)
         {
            var c:DisplayObject = mainSprite.getChildAt(i);
            if (box.containsRect(c.getBounds(mainSprite))) c.visible = false;
         }
         if (book is SimpleButton) SimpleButton(book).enabled = false;
      }

      private function initText():void
      {
         for each (var id:int in item)
         {
            itemObject[id] = mainSprite.getChildByName("txt" + id) as TextField;
            TextField(itemObject[id]).text = String(ExchangeServer.getInstance().getItemById(id));
         }
      }

      private function dialogClose(e:MouseEvent):void
      {
         SocketClient.instance.removeEventListener("57_8", onExchangeRes);
         ModalDialogManager.getInstance().removeModalDialog(mainSprite);
         DisplayUtil.stopAndRemove(mainSprite);
      }

      private function check():void
      {
         for each (var name:String in objName)
         {
            if (name.indexOf(clothesStr) != -1 && checkHas(name)) unClick(name, "这个战利品只可以兑换一次哦！");
            else if (checkCount(name)) unClick(name, "你还没有集齐兑换这件战利品的奖章哦！");
         }
      }

      private function onExchange(e:MouseEvent):void
      {
         if (isClicking) return;
         var t:* = e.target;
         if (t == null || objName.indexOf(t.name) < 0 || !exchangeMap.CAN[t.name]) return;
         isClicking = true;
         SocketClient.instance.addEventListener("57_8", onExchangeRes);
         ExchangeServer.getInstance().exchange(int(exchangeMap.EXCHANGE_ID[t.name]));
      }

      private function checkCount(name:String):Boolean
      {
         var need:Array = exchangeMap.ITEM_COUNT_CHECK[name] as Array;
         if (need == null || need.length == 0) return false;
         for each (var n:Array in need)
         {
            if (ExchangeServer.getInstance().getItemById(int(n[0])) < int(n[1])) return true;
         }
         return false;
      }

      private function unClick(name:String, tip:String):void
      {
         var b:SimpleButton = mainSprite.getChildByName(name) as SimpleButton;
         if (b == null) return;
         DisplayUtil.applyGray(b);
         TipsManager.getInstance().addTips(b, tip);
         b.enabled = false;
         exchangeMap.CAN[name] = false;
      }

      private function checkHas(name:String):Boolean
      {
         return ExchangeServer.getInstance().checkClothesHas(int(exchangeMap.HAS[name]));
      }

      private function onExchangeRes(e:SocketClientEvent):void
      {
         isClicking = false;
         SocketClient.instance.removeEventListener("57_8", onExchangeRes);
         var res:int = int(e.params.res);
         if (res == 1)
         {
            var got:Array = exchangeMap.RESULT_MAP[int(e.params.id)] as Array;
            var panel:IMaterialGetPanel = ServiceContainer.getService(IMaterialGetPanel) as IMaterialGetPanel;
            if (got != null && panel != null) panel.showPanel(got[0], got[1], got[2]);
            initText();
            check();
         }
         else if (res == 307) NewDialog.showSucceedMessage("你已经不能再兑换更多该物品了！");
         else if (res == 302) NewDialog.showSucceedMessage("你已经兑换过该物品了。");
         else NewDialog.showFailMessage("兑换失败！");
      }
   }
}
