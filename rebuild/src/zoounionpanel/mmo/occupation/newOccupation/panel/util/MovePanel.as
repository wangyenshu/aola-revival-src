package mmo.occupation.newOccupation.panel.util
{
   import flash.display.MovieClip;
   import flash.display.Sprite;
   import flash.events.Event;
   import flash.utils.getTimer;
   
   public class MovePanel extends MovieClip
   {
      
      private var total:int;
      
      private var head:int;
      
      private var tail:int;
      
      private var itemWidth:int;
      
      private var itemContainer:Sprite;
      
      private var itemMask:MovieClip;
      
      private var itemS:Array;
      
      private var needToMoveDistance:int;
      
      private var eachMoveDistance:int = 60;
      
      private var eachMoveItmeCount:int;
      
      private var direction:int = 1;
      
      private const RIGHT:int = 1;
      
      private const LEFT:int = -1;
      
      private var lastTime:int;
      
      private var delay:int = 10;
      
      private var currentSelectId:int;
      
      private var offset:int;
      
      private var scrolling:Boolean;
      
      public function MovePanel(param1:int, param2:int, param3:Array, param4:MovieClip, param5:int = 10)
      {
         var _loc6_:MovieClip = null;
         super();
         this.itemS = param3;
         this.eachMoveItmeCount = param1;
         this.itemWidth = param2;
         this.offset = param5;
         this.total = param3.length;
         this.head = 0;
         this.tail = Math.min(this.total,param1) - 1;
         this.lastTime = getTimer();
         this.itemContainer = new Sprite();
         var _loc7_:int = 0;
         while(_loc7_ < this.total)
         {
            _loc6_ = param3[_loc7_] as MovieClip;
            _loc6_.x = _loc7_ * param2 + param5;
            _loc6_.y = 0;
            this.itemContainer.addChild(_loc6_);
            _loc7_++;
         }
         this.itemContainer.x = -1 * param5;
         addChild(this.itemContainer);
         this.x = param4.x;
         this.y = param4.y;
         param4.x = 0;
         param4.y = 0;
         this.itemContainer.mask = param4;
         addChild(param4);
      }
      
      public function moveLeft() : Boolean
      {
         var _loc1_:int = 0;
         if(this.scrolling)
         {
            return true;
         }
         if(this.total - 1 - this.tail > this.eachMoveItmeCount)
         {
            this.needToMoveDistance = this.eachMoveItmeCount * this.itemWidth;
            _loc1_ = this.eachMoveItmeCount;
         }
         else
         {
            this.needToMoveDistance = (this.total - 1 - this.tail) * this.itemWidth;
            _loc1_ = this.total - 1 - this.tail;
         }
         if(this.needToMoveDistance == 0)
         {
            return false;
         }
         this.head += _loc1_;
         this.tail += _loc1_;
         this.direction = this.LEFT;
         this.scrolling = true;
         this.move();
         if(this.total - 1 - this.tail == 0)
         {
            return false;
         }
         return true;
      }
      
      public function moveRight() : Boolean
      {
         var _loc1_:int = 0;
         if(this.scrolling)
         {
            return true;
         }
         if(this.head > this.eachMoveItmeCount)
         {
            this.needToMoveDistance = this.eachMoveItmeCount * this.itemWidth;
            _loc1_ = this.eachMoveItmeCount;
         }
         else
         {
            this.needToMoveDistance = this.head * this.itemWidth;
            _loc1_ = this.head;
         }
         if(this.needToMoveDistance == 0)
         {
            return false;
         }
         this.head -= _loc1_;
         this.tail -= _loc1_;
         this.direction = this.RIGHT;
         this.scrolling = true;
         this.move();
         if(this.head == 0)
         {
            return false;
         }
         return true;
      }
      
      private function move() : void
      {
         addEventListener(Event.ENTER_FRAME,this.onMoving);
      }
      
      private function onMoving(param1:Event) : void
      {
         var _loc2_:int = 0;
         if(this.needToMoveDistance == 0)
         {
            removeEventListener(Event.ENTER_FRAME,this.onMoving);
            this.scrolling = false;
         }
         else
         {
            _loc2_ = getTimer();
            if(_loc2_ - this.lastTime > this.delay)
            {
               this.lastTime = _loc2_;
               if(this.needToMoveDistance - this.eachMoveDistance > 0)
               {
                  this.needToMoveDistance -= this.eachMoveDistance;
                  this.itemContainer.x += this.direction * this.eachMoveDistance;
               }
               else
               {
                  this.itemContainer.x += this.direction * this.needToMoveDistance;
                  this.needToMoveDistance = 0;
               }
            }
         }
      }
   }
}

