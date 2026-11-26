package mmo.common
{
   import flash.display.DisplayObjectContainer;
   import flash.display.MovieClip;
   import flash.display.SimpleButton;
   import flash.events.MouseEvent;
   import flash.text.TextField;

   /** REVIVAL. The later util library's UIUtil: a panel's buttons, texts and clips by name. */
   public class UIUtil
   {
      public static function addButtonClick(p:DisplayObjectContainer, name:String, f:Function):void
      {
         var b:SimpleButton = p.getChildByName(name) as SimpleButton;
         if (b == null) throw new Error("button:" + name + " not exist.");
         b.addEventListener(MouseEvent.CLICK, f);
      }

      public static function removeButtonClick(p:DisplayObjectContainer, name:String, f:Function):void
      {
         var b:SimpleButton = p.getChildByName(name) as SimpleButton;
         if (b == null) throw new Error("button:" + name + " not exist.");
         b.removeEventListener(MouseEvent.CLICK, f);
      }

      public static function addButtonClickIfExist(p:DisplayObjectContainer, name:String, f:Function):void
      {
         var b:SimpleButton = p.getChildByName(name) as SimpleButton;
         if (b) b.addEventListener(MouseEvent.CLICK, f);
      }

      public static function removeButtonClickIfExist(p:DisplayObjectContainer, name:String, f:Function):void
      {
         var b:SimpleButton = p.getChildByName(name) as SimpleButton;
         if (b) b.removeEventListener(MouseEvent.CLICK, f);
      }

      public static function setTextField(p:DisplayObjectContainer, name:String, value:Object):void
      {
         (p.getChildByName(name) as TextField).text = value.toString();
      }

      public static function stopMovieClip(p:DisplayObjectContainer, name:String, frame:int):void
      {
         var mc:MovieClip = p.getChildByName(name) as MovieClip;
         if (mc == null) throw new Error("movie clip:" + name + " not exist.");
         mc.gotoAndStop(frame);
      }

      public static function setButtonEnabled(b:SimpleButton, enabled:Boolean, noMouse:Boolean = false):void
      {
         if (enabled)
         {
            DisplayUtil.clearFilters(b);
            b.mouseEnabled = true;
         }
         else
         {
            DisplayUtil.applyGray(b);
            if (noMouse) b.mouseEnabled = false;
         }
      }
   }
}
