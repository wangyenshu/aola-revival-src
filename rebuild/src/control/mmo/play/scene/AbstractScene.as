package mmo.play.scene
{
   import flash.display.DisplayObject;
   import flash.display.Sprite;

   /** REBUILT. Named art layers every scene symbol carries. */
   public class AbstractScene extends Sprite
   {
      public function AbstractScene()
      {
         super();
      }

      public function get backGround():Sprite
      {
         return getChildByName("background") as Sprite;
      }

      /**
       * REVIVAL: where a quest script made for a room of 2010 puts its things (theirs is backGround, renamed taskGround
       * in the script: tools/abc_rename.py): a layer of the background moved by taskShift, set by the room's patch
       * (ScenePatches) when the 2010 room was wider or laid out otherwise. 理想职业-星际艺人's 服装 (taskext/task326).
       */
      public var taskShift:Number = 0;

      public function get taskGround():Sprite
      {
         var bg:Sprite = backGround;
         if (bg == null) return this;
         var l:Sprite = bg.getChildByName("revivalTaskGround") as Sprite;
         if (l == null)
         {
            l = new Sprite();
            l.name = "revivalTaskGround";
            bg.addChild(l);
         }
         l.x = taskShift;
         return l;
      }

      /** The later engine's: a room drawn anew (倒立金字塔's coffin room opens) puts a new background in place of the old. */
      public function switchBackground(layer:Sprite):void
      {
         if (layer == null) return;
         var old:DisplayObject = backGround;
         var at:int = old != null && old.parent == this ? getChildIndex(old) : 0;
         if (old != null && old.parent == this) removeChild(old);
         layer.name = "background";
         addChildAt(layer, at);
      }

      private var _needValidateLeave:Boolean = true;

      /** The later engine's flag (asking before leaving a room); kept, not used. */
      public function get needValidateLeave():Boolean
      {
         return _needValidateLeave;
      }

      public function set needValidateLeave(v:Boolean):void
      {
         _needValidateLeave = v;
      }

      public function get foreGround():Sprite
      {
         return getChildByName("foreground") as Sprite;
      }

      public function get container():Sprite
      {
         return getChildByName("overlap") as Sprite;
      }

      public function get topGround():Sprite
      {
         return getChildByName("topground") as Sprite;
      }

      public function get obStruction():Sprite
      {
         return getChildByName("obstruction") as Sprite;
      }

      /** Scenes cache their still layers as bitmaps (2012/13 scenes call it from cacheSceneLayers). */
      protected function cacheLayer(layer:DisplayObject):void
      {
         if (layer != null) layer.cacheAsBitmap = true;
      }

      /** Where players are placed: the overlap layer, else foreground, else the scene. */
      public function get playerLayer():Sprite
      {
         return container || foreGround || this;
      }
   }
}
