package mmo.buyback.stuff.dropdownlist
{
   import flash.display.DisplayObject;
   import flash.display.Sprite;
   import flash.events.Event;
   import flash.text.TextField;
   import mmo.loader.layer.LayerManager;
   
   public class DropDownList extends Sprite
   {
      
      private static const SUB_LIST_HEIGHT:int = 300;
      
      private var _container:DropDownListContainer;
      
      private var _dropDownListUI:Sprite;
      
      private var _mouseHitAreas:Array;
      
      public function DropDownList()
      {
         super();
         this._mouseHitAreas = [];
         this.initView();
         this.addEventListener(Event.ENTER_FRAME,this.onEnterFrame,false,0,true);
      }
      
      public function setText(param1:String) : void
      {
         var _loc2_:TextField = this._dropDownListUI.getChildByName("txt") as TextField;
         _loc2_.text = param1;
      }
      
      public function setMaskHeight(param1:int) : void
      {
         this._container.setMaskHeight(param1);
      }
      
      public function addSubButton(param1:Sprite) : void
      {
         this._container.addSubButton(param1);
         param1.addEventListener(DropDownListEvent.SELECT_CHANGED,this.onSelectedAType);
      }
      
      public function dispose() : void
      {
         if(this._container != null)
         {
            this._container.dispose();
            this._container = null;
         }
         this.removeEventListener(Event.ENTER_FRAME,this.onEnterFrame);
         this._mouseHitAreas = null;
      }
      
      override public function addChild(param1:DisplayObject) : DisplayObject
      {
         this._mouseHitAreas.push(param1);
         return super.addChild(param1);
      }
      
      private function initView() : void
      {
         this._dropDownListUI = new DropDownListUI();
         this.addChild(this._dropDownListUI);
         this._container = new DropDownListContainer(this);
         this._container.x = 11.35;
         this._container.y = 18.3;
         this.setMaskHeight(SUB_LIST_HEIGHT);
      }
      
      private function onEnterFrame(param1:Event) : void
      {
         var _loc4_:Sprite = null;
         var _loc5_:Sprite = null;
         var _loc2_:Boolean = false;
         var _loc3_:Array = this._mouseHitAreas;
         for each(_loc5_ in _loc3_)
         {
            if(_loc5_.hitTestPoint(LayerManager.stage.mouseX,LayerManager.stage.mouseY))
            {
               _loc2_ = true;
               _loc4_ = _loc5_;
               break;
            }
         }
         if(_loc2_)
         {
            this.nextFrame();
         }
         else
         {
            this.prevFrame();
         }
      }
      
      private function nextFrame() : void
      {
         this._container.nextFrame();
      }
      
      private function prevFrame() : void
      {
         this._container.prevFrame();
      }
      
      private function onSelectedAType(param1:DropDownListEvent) : void
      {
         var _loc2_:String = param1.params["text"] as String;
         this.setText(_loc2_);
         this._container.prevFrame();
         this.dispatchEvent(param1);
      }
   }
}

