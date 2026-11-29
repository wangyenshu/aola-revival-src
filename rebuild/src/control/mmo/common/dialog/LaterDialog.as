package mmo.common.dialog
{
   import flash.display.DisplayObject;
   import flash.display.Sprite;
   import flash.events.MouseEvent;
   import mmo.common.ModalDialog;
   import mmo.common.ModalDialogEvent;

   /**
    * LATER: the later NewDialog as far as 骇客小黑数字迷阵's panel (activity140620 numbermazepanel) asks
    * it, whose code names this class instead (tools/abc_rename.py, build/all.sh): the January 2013
    * NewDialog's messages, and showCustomDialog(sprite, onOK, onCancel), which the 2013 class lacks: the
    * sprite as a dialog, its btnOK (btnOk) and btnCancel (btnClose) closing it, onOK or onCancel after.
    */
   public class LaterDialog
   {
      public static function showMessage(text:String, icon:DisplayObject = null):void
      {
         NewDialog.showMessage(text, icon);
      }

      public static function showFailMessage(text:String):void
      {
         NewDialog.showFailMessage(text);
      }

      public static function showSucceedMessage(text:String):void
      {
         NewDialog.showSucceedMessage(text);
      }

      public static function getCustomDialog(sprite:Sprite = null):ModalDialog
      {
         return NewDialog.getCustomDialog(sprite);
      }

      public static function showCustomDialog(sprite:Sprite, onOK:Function = null, onCancel:Function = null):ModalDialog
      {
         var md:ModalDialog = NewDialog.getCustomDialog(sprite);
         var click:Function = function(e:MouseEvent):void
         {
            var name:String = e.target != null ? String(e.target.name) : "";
            if (name == "btnOK" || name == "btnOk") md.close(false);
            else if (name == "btnCancel" || name == "btnClose") md.close(true);
         };
         sprite.addEventListener(MouseEvent.CLICK, click);
         var closed:Function = function(e:ModalDialogEvent):void
         {
            sprite.removeEventListener(MouseEvent.CLICK, click);
            md.removeEventListener(ModalDialogEvent.CLOSE, closed);
         };
         md.addEventListener(ModalDialogEvent.OK, function(e:ModalDialogEvent):void { if (onOK != null) onOK.apply(); });
         md.addEventListener(ModalDialogEvent.CANCEL, function(e:ModalDialogEvent):void { if (onCancel != null) onCancel.apply(); });
         md.addEventListener(ModalDialogEvent.CLOSE, closed);
         md.show();
         return md;
      }
   }
}
