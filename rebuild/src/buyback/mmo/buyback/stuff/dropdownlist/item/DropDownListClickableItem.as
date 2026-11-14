package mmo.buyback.stuff.dropdownlist.item
{
   import flash.display.MovieClip;
   import flash.display.Sprite;
   import flash.events.MouseEvent;
   import mmo.loader.layer.LayerManager;
   
   public class DropDownListClickableItem extends Sprite
   {
      
      protected var _button:MovieClip;
      
      public function DropDownListClickableItem()
      {
         super();
      }
      
      public function get hitSprite() : Sprite
      {
         return this._button.getChildByName("hitSprite") as Sprite;
      }
      
      protected function setButton(param1:MovieClip) : void
      {
         this._button = param1;
         this._button.gotoAndStop(1);
         this.addChild(this._button);
         this._button.addEventListener(MouseEvent.ROLL_OVER,this.onRollOverBtn,false,0,true);
         this._button.addEventListener(MouseEvent.ROLL_OUT,this.onRollOutBtn,false,0,true);
         this._button.addEventListener(MouseEvent.MOUSE_DOWN,this.onMouseDownBtn,false,0,true);
         this._button.addEventListener(MouseEvent.MOUSE_UP,this.onMouseUpBtn,false,0,true);
         this._button.addEventListener(MouseEvent.CLICK,this.onMouseClickThis,false,0,true);
         this._button.hitArea = this.hitSprite;
         this.hitSprite.visible = false;
      }
      
      protected function onMouseClickThis(param1:MouseEvent) : void
      {
      }
      
      protected function onRollOverBtn(param1:MouseEvent) : void
      {
         this._button.gotoAndStop(2);
      }
      
      protected function onRollOutBtn(param1:MouseEvent) : void
      {
         this._button.gotoAndStop(1);
      }
      
      protected function onMouseDownBtn(param1:MouseEvent) : void
      {
         this._button.gotoAndStop(3);
      }
      
      protected function onMouseUpBtn(param1:MouseEvent) : void
      {
         if(this._button.hitTestPoint(LayerManager.stage.mouseX,LayerManager.stage.mouseY))
         {
            this._button.gotoAndStop(2);
         }
         else
         {
            this._button.gotoAndStop(1);
         }
      }
   }
}

