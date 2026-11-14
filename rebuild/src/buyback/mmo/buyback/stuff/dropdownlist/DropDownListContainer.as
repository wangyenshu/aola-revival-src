package mmo.buyback.stuff.dropdownlist
{
   import com.greensock.TweenLite;
   import com.greensock.easing.Cubic;
   import flash.display.Sprite;
   import flash.geom.Point;
   import mmo.buyback.stuff.dropdownlist.item.DropDownListClickableItem;
   
   public class DropDownListContainer extends Sprite
   {
      
      private static const TIME:Number = 0.5;
      
      private var _showingState:int;
      
      private var _subButtonsList:Array;
      
      private var _board:Sprite;
      
      private var _background:Sprite;
      
      private var _maskHeight:int;
      
      private var _buttonsHeight:int;
      
      private var _father:Sprite;
      
      public function DropDownListContainer(param1:Sprite)
      {
         super();
         this._father = param1;
         this._subButtonsList = [];
         this.initView();
      }
      
      public function setMaskHeight(param1:int) : void
      {
         this._maskHeight = param1;
      }
      
      public function addSubButton(param1:Sprite) : void
      {
         var _loc2_:Sprite = null;
         if(param1 is DropDownListClickableItem)
         {
            _loc2_ = (param1 as DropDownListClickableItem).hitSprite;
         }
         else
         {
            _loc2_ = param1;
         }
         param1.y = this._buttonsHeight + 2;
         this._buttonsHeight += _loc2_.height;
         this._board.addChild(param1);
         this._subButtonsList.push(param1);
         this._background.height = this._buttonsHeight + 4 < this._maskHeight ? this._buttonsHeight + 4 : this._maskHeight;
      }
      
      public function nextFrame() : void
      {
         var _loc1_:int = 0;
         var _loc2_:Number = NaN;
         if(this._showingState == 8)
         {
            this.stopMoving();
         }
         if((this._showingState & 9) > 0)
         {
            if(this.parent == null || !this.parent.contains(this))
            {
               this._father.addChild(this);
            }
            this.refreshMask();
            this._showingState = 2;
            TweenLite.to(this._board,0.3,{
               "alpha":1,
               "ease":Cubic.easeIn
            });
            TweenLite.to(this._background,0.3,{
               "alpha":1,
               "onComplete":this.onShowed,
               "ease":Cubic.easeIn
            });
            this.visible = true;
         }
         if((this._showingState & 6) > 0)
         {
            if(this._board.height > this._maskHeight)
            {
               _loc1_ = mouseY;
               if(_loc1_ < 3)
               {
                  _loc1_ = 3;
               }
               if(_loc1_ > this._maskHeight - 3)
               {
                  _loc1_ = this._maskHeight - 3;
               }
               _loc2_ = (_loc1_ - 4) / (this._maskHeight - 10) * (this._maskHeight - this._board.height);
            }
            this._board.y += (_loc2_ - this._board.y) * 0.25;
         }
      }
      
      public function prevFrame() : void
      {
         if(this._showingState == 2)
         {
            this.stopMoving();
         }
         if((this._showingState & 6) > 0)
         {
            this.refreshMask();
            this._showingState = 8;
            TweenLite.to(this._board,0.4,{
               "alpha":0,
               "ease":Cubic.easeIn
            });
            TweenLite.to(this._background,0.4,{
               "alpha":0,
               "onComplete":this.onHided,
               "ease":Cubic.easeIn
            });
         }
      }
      
      public function dispose() : void
      {
         this.stopMoving();
         this._subButtonsList = null;
      }
      
      override public function hitTestPoint(param1:Number, param2:Number, param3:Boolean = false) : Boolean
      {
         if((this._showingState & 1) > 0)
         {
            return false;
         }
         return super.hitTestPoint(param1,param2,param3);
      }
      
      private function onShowed() : void
      {
         this._showingState = 4;
      }
      
      private function onHided() : void
      {
         if(this.parent != null && this.parent.contains(this))
         {
            this.parent.removeChild(this);
         }
         this._showingState = 1;
         this.visible = false;
      }
      
      private function initView() : void
      {
         this._background = new BackGround();
         this._background.alpha = 0;
         this.addChild(this._background);
         this._board = new Sprite();
         this._board.alpha = 0;
         this.addChild(this._board);
         this.onHided();
         this._buttonsHeight = 0;
      }
      
      private function stopMoving() : void
      {
         TweenLite.killTweensOf(this._background);
         TweenLite.killTweensOf(this._board);
      }
      
      private function refreshMask() : void
      {
         var _loc1_:Point = this.localToGlobal(new Point(0,0));
         var _loc2_:Sprite = new Sprite();
         _loc2_.graphics.beginFill(16711680);
         _loc2_.graphics.drawRect(_loc1_.x - 1,_loc1_.y,this.width,this._maskHeight);
         _loc2_.graphics.endFill();
         this.mask = _loc2_;
      }
   }
}

