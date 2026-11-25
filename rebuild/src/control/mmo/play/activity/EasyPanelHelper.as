package mmo.play.activity
{
   import flash.display.DisplayObject;
   import flash.events.Event;
   import flash.events.MouseEvent;
   import flash.utils.Dictionary;
   import mmo.common.utils.panel.modaldialog.ModalDialogManager;

   /**
    * REVIVAL. The later client's helper for a small confirm panel (星辉之城's panels of 2013 use it):
    * shown as a modal dialog; its 确定 (btnOk …) closes it and calls back, its 取消 calls the other
    * back, its 关闭 only closes it.
    */
   public class EasyPanelHelper extends Dictionary
   {
      private var handlers:Object;
      private var panel:DisplayObject;
      private var afterSure:Function;
      private var afterCancel:Function;

      public function EasyPanelHelper()
      {
         super();
         handlers = {
            "btnOK": sure, "btnOk": sure, "btnok": sure, "btnSure": sure, "btnsure": sure,
            "btnClose": closePanel, "btnclose": closePanel, "btnCancel": cancel, "btncancel": cancel
         };
      }

      public function showPanel(p:DisplayObject, align:int = -1, onSure:Function = null, onCancel:Function = null):void
      {
         panel = p;
         afterSure = onSure;
         afterCancel = onCancel;
         panel.addEventListener(MouseEvent.CLICK, onClick);
         panel.addEventListener(Event.REMOVED_FROM_STAGE, onRemoved);
         ModalDialogManager.getInstance().addModalDialogWithChangLayer(panel, align);
      }

      private function onRemoved(e:Event):void
      {
         panel.removeEventListener(MouseEvent.CLICK, onClick);
         panel.removeEventListener(Event.REMOVED_FROM_STAGE, onRemoved);
      }

      private function onClick(e:MouseEvent):void
      {
         var name:String = e.target.name;
         if (handlers.hasOwnProperty(name)) handlers[name]();
      }

      private function sure():void
      {
         closePanel();
         if (afterSure != null) afterSure();
      }

      private function cancel():void
      {
         closePanel();
         if (afterCancel != null) afterCancel();
      }

      private function closePanel():void
      {
         ModalDialogManager.getInstance().removeModalDialog(panel);
      }
   }
}
