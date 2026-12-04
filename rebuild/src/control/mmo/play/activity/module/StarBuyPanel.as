package mmo.play.activity.module
{
   import flash.display.MovieClip;
   import flash.events.MouseEvent;
   import flash.text.TextField;
   import mmo.common.AlignType;
   import mmo.common.ProgressFullSprite;
   import mmo.common.dialog.NewDialog;
   import mmo.common.material.MaterialResultDialogHelper;
   import mmo.common.user.UserInfo;
   import mmo.common.utils.panel.modaldialog.ModalDialogManager;
   import mmo.framework.comm.SocketClient;
   import mmo.framework.comm.SocketClientEvent;

   /**
    * REVIVAL. The later play.swf's StarBuyPanel (lost): buy a number of something for 星币 on a panel of the caller's
    * (btnDec, btnAdd, txtNum, txtCost, txtMy, btnSure, btnClose), sent as cmd {num} on extensionName; the answer's res 1 is
    * done (afterBuy(num)), else the 2013 failure messages. 光翼联盟's 公会 buy their 体力 with it (1 星币 a point).
    */
   public class StarBuyPanel
   {
      public var cmd:String;
      public var extensionName:String;

      private var view:MovieClip;
      private var price:int;
      private var afterBuy:Function;
      private var max:int;
      private var num:int = 1;

      public function StarBuyPanel(view:MovieClip, price:int, afterBuy:Function, max:int)
      {
         this.view = view;
         this.price = Math.max(0, price);
         this.afterBuy = afterBuy;
         this.max = Math.max(1, max);
         this.num = Math.min(this.max, Math.max(1, this.max));
      }

      public function showPanel():void
      {
         update();
         view.addEventListener(MouseEvent.CLICK, onClick);
         ModalDialogManager.getInstance().addModalDialogWithChangLayer(view, AlignType.MIDDLE_CENTER);
      }

      private function update():void
      {
         text("txtNum", String(num));
         text("txtCost", String(num * price));
         text("txtMy", String(UserInfo.xingbi));
      }

      private function text(name:String, s:String):void
      {
         var t:TextField = view.getChildByName(name) as TextField;
         if (t != null) t.text = s;
      }

      private function close():void
      {
         view.removeEventListener(MouseEvent.CLICK, onClick);
         ModalDialogManager.getInstance().removeModalDialog(view);
      }

      private function onClick(e:MouseEvent):void
      {
         var n:String = e.target.name;
         if (n == "btnClose") close();
         else if (n == "btnAdd") { num = Math.min(max, num + 1); update(); }
         else if (n == "btnDec") { num = Math.max(1, num - 1); update(); }
         else if (n == "btnSure") buy();
      }

      private function buy():void
      {
         if (UserInfo.xingbi < num * price)
         {
            NewDialog.showFailMessage("很抱歉，你的星币余额不足，目前你拥有" + UserInfo.xingbi + "星币。");
            return;
         }
         var bought:int = num;
         var answer:Function = function(e:SocketClientEvent):void
         {
            ProgressFullSprite.close();
            SocketClient.instance.removeEventListener(cmd, answer);
            close();
            if (int(e.params.res) == 1)
            {
               if (afterBuy != null) afterBuy(bought);
            }
            else MaterialResultDialogHelper.showMaterialResultDialog(int(e.params.res), true);
         };
         ProgressFullSprite.show();
         SocketClient.instance.addEventListener(cmd, answer);
         SocketClient.instance.sendXtMessage(extensionName, cmd, {"num": bought});
      }
   }
}
