package mmo.common.dialog
{
   import flash.display.Sprite;
   import mmo.common.ModalDialog;
   import mmo.common.ModalDialogEvent;

   /**
    * REVIVAL. The later common library's DialogProxy: a sprite shown as a custom dialog, its OK,
    * cancel and close calls (with the sprite and the params, or none for showDialog2).
    */
   public class DialogProxy
   {
      private var _dialogSprite:Sprite;
      private var _onOK:Function;
      private var _onCancel:Function;
      private var _onClose:Function;
      private var _params:Array;
      private var _thisObj:*;
      private var _noParams:Boolean = false;
      private var _dialog:ModalDialog;

      public function DialogProxy(sprite:Sprite, onOK:Function = null, onCancel:Function = null, onClose:Function = null, params:Array = null, thisObj:* = null)
      {
         _dialogSprite = sprite;
         _onOK = onOK;
         _onCancel = onCancel;
         _onClose = onClose;
         _params = params;
         _thisObj = thisObj;
      }

      public static function showDialog(sprite:Sprite, onOK:Function = null, onCancel:Function = null, onClose:Function = null, params:Array = null, thisObj:* = null):DialogProxy
      {
         var p:DialogProxy = new DialogProxy(sprite, onOK, onCancel, onClose, params, thisObj);
         p.show();
         return p;
      }

      public static function showDialog2(sprite:Sprite, onOK:Function = null, onCancel:Function = null, onClose:Function = null):DialogProxy
      {
         var p:DialogProxy = new DialogProxy(sprite, onOK, onCancel, onClose);
         p.show2();
         return p;
      }

      public function show(align:int = 4):void
      {
         _dialog = NewDialog.getCustomDialog(_dialogSprite);
         _dialog.addEventListener(ModalDialogEvent.OK, onOK);
         _dialog.addEventListener(ModalDialogEvent.CANCEL, onCancel);
         _dialog.addEventListener(ModalDialogEvent.CLOSE, onClose);
         _dialog.show();
      }

      public function show2(align:int = 4):void
      {
         _noParams = true;
         show(align);
      }

      private function call(f:Function):void
      {
         if (f == null) return;
         if (_noParams) f.apply();
         else f.apply(_thisObj, [_dialogSprite, _params]);
      }

      private function onOK(e:ModalDialogEvent):void { call(_onOK); }
      private function onCancel(e:ModalDialogEvent):void { call(_onCancel); }

      private function onClose(e:ModalDialogEvent):void
      {
         call(_onClose);
         _dialog.removeEventListener(ModalDialogEvent.OK, onOK);
         _dialog.removeEventListener(ModalDialogEvent.CANCEL, onCancel);
         _dialog.removeEventListener(ModalDialogEvent.CLOSE, onClose);
      }
   }
}
