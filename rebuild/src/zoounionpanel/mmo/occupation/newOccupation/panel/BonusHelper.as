package mmo.occupation.newOccupation.panel
{
   import flash.display.MovieClip;
   import mmo.common.bonus.ShowBonusHelper;
   import mmo.common.dialog.NewDialog;
   import mmo.interfaces.ServiceContainer;
   import mmo.interfaces.occupation.IOccupationService;
   
   public class BonusHelper
   {
      
      public function BonusHelper()
      {
         super();
      }
      
      public static function updateBonusState(param1:int, param2:int) : void
      {
         var _loc3_:IOccupationService = null;
         var _loc4_:* = undefined;
         _loc3_ = ServiceContainer.instance.getService(IOccupationService) as IOccupationService;
         for each(_loc4_ in _loc3_.myOccupationInfo)
         {
            if(_loc4_.type == param1)
            {
               _loc4_.bonus = param2;
            }
         }
      }
      
      public static function reOrderBonusMc(param1:Array) : void
      {
         var _loc3_:int = 0;
         var _loc4_:MovieClip = null;
         var _loc5_:MovieClip = null;
         var _loc2_:Array = [3,2,1,4];
         _loc3_ = 0;
         while(_loc3_ < param1.length)
         {
            _loc4_ = MovieClip(param1[_loc3_]);
            _loc5_ = _loc4_.getChildByName(_loc4_.name.replace("mc","mcTs")) as MovieClip;
            if(_loc5_.currentFrame == 3)
            {
               _loc4_.order = 1;
            }
            if(_loc5_.currentFrame == 2)
            {
               _loc4_.order = 2;
            }
            if(_loc5_.currentFrame == 1)
            {
               _loc4_.order = 3;
            }
            if(_loc5_.currentFrame == 4)
            {
               _loc4_.order = 4;
            }
            _loc3_++;
         }
         param1.sortOn(["order","name"],[Array.NUMERIC]);
      }
      
      private static function swapMc(param1:Array, param2:int) : void
      {
         var _loc3_:int = 0;
         var _loc4_:* = 0;
         var _loc5_:MovieClip = null;
         _loc3_ = 0;
         _loc4_ = int(param1.length - 1);
         while(_loc3_ < param1.length)
         {
            while(_loc3_ < param1.length)
            {
               if(MovieClip(param1[_loc3_]).currentFrame != param2)
               {
                  break;
               }
               _loc3_++;
            }
            while(_loc4_ > 0)
            {
               if(MovieClip(param1[_loc4_]).currentFrame == param2)
               {
                  break;
               }
               _loc4_--;
            }
            if(_loc3_ < _loc4_)
            {
               _loc5_ = param1[_loc3_];
               param1[_loc3_] = param1[_loc4_];
               param1[_loc4_] = _loc5_;
            }
            _loc3_++;
            _loc4_--;
         }
      }
      
      private static function getHead(param1:Array, param2:int) : int
      {
         var _loc3_:int = 0;
         while(_loc3_ < param1.length)
         {
            if(MovieClip(param1[_loc3_]).currentFrame == param2)
            {
               return _loc3_;
            }
            _loc3_++;
         }
         return -1;
      }
      
      public static function bonusTips(param1:int, param2:Array) : void
      {
         if(param1 == -1)
         {
            NewDialog.showMessage("你的在线时间已经过了一半了，所有奖励只能得到一半了哦!");
            showGiftByArrray(param2);
         }
         else if(param1 == -2)
         {
            NewDialog.showMessage("你的在线时间已经用光了，不能到奖励了哦!");
         }
         else
         {
            showGiftByArrray(param2);
         }
      }
      
      private static function showGiftByArrray(param1:Array) : void
      {
         ShowBonusHelper.showBonus(param1,null);
      }
   }
}

