package mmo.play.activity.handler.money
{
   import flash.display.DisplayObjectContainer;
   import flash.events.Event;
   import flash.text.TextField;
   import mmo.framework.comm.Commands;
   import mmo.framework.comm.SocketClient;
   import mmo.play.activity.helper.ItemQuantity_Helper;

   /**
    * REVIVAL (aola-revival). The later engine's MyItemHandler (the 2013 engine has none), as its
    * MyXingBiHandler for an item: keeps the text field `txtName` of `container` showing how many of
    * item `itemId` the player has, again on every onAmountUpdated, until the container leaves the
    * stage or dispose(). 天启七星's panels show the 星之力 and 魂晶 with it.
    */
   public class MyItemHandler
   {
      private var _container:DisplayObjectContainer;
      private var _itemId:int;
      private var _txtName:String;
      private var _autoDispose:Boolean;
      private var _listening:Boolean;

      public function MyItemHandler(container:DisplayObjectContainer, itemId:int, txtName:String, autoDispose:Boolean = true)
      {
         super();
         _container = container;
         _itemId = itemId;
         _txtName = txtName;
         _autoDispose = autoDispose;
         init();
      }

      private function init():void
      {
         if (_container == null || !(_container.getChildByName(_txtName) is TextField)) return;
         if (!_listening)
         {
            _listening = true;
            SocketClient.instance.addEventListener(Commands.cmd_notify_amount_update, onAmount);
            _container.addEventListener(Event.REMOVED_FROM_STAGE, onRemoved);
         }
         update();
      }

      private function onAmount(e:*):void
      {
         update();
      }

      private function update():void
      {
         if (_container == null) return;
         var tf:TextField = _container.getChildByName(_txtName) as TextField;
         if (tf != null) tf.text = String(ItemQuantity_Helper.getItemQuantity(_itemId));
      }

      private function onRemoved(e:Event):void
      {
         if (_autoDispose) dispose();
      }

      public function dispose():void
      {
         if (_container != null) _container.removeEventListener(Event.REMOVED_FROM_STAGE, onRemoved);
         SocketClient.instance.removeEventListener(Commands.cmd_notify_amount_update, onAmount);
         _listening = false;
         _container = null;
      }
   }
}
