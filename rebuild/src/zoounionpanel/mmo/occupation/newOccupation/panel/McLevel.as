package mmo.occupation.newOccupation.panel
{
   import flash.display.MovieClip;
   import flash.events.MouseEvent;
   import flash.text.TextField;
   import mmo.common.DisplayUtil;
   import mmo.common.ProgressFullSprite;
   import mmo.common.moudule.ModuleEvent;
   import mmo.common.utils.panel.modaldialog.ModalDialogManager;
   import mmo.common.utils.tips.TipsManager;
   import mmo.framework.comm.OccupationClient;
   import mmo.framework.comm.SocketClient;
   import mmo.framework.comm.SocketClientEvent;
   import mmo.interfaces.occupation.OccupationType;
   import mmo.occupation.newOccupation.ITaskPanel;
   import mmo.play.scene.SceneManager;
   
   public class McLevel extends MovieClip implements ITaskPanel
   {
      
      public static const BONUS_COUNT_CHANGE:String = "bonus_count_change";
      
      public var light1:MovieClip;
      
      public var light10:MovieClip;
      
      public var light11:MovieClip;
      
      public var light12:MovieClip;
      
      public var light2:MovieClip;
      
      public var light3:MovieClip;
      
      public var light4:MovieClip;
      
      public var light5:MovieClip;
      
      public var light6:MovieClip;
      
      public var light7:MovieClip;
      
      public var light8:MovieClip;
      
      public var light9:MovieClip;
      
      public var mc1:MovieClip;
      
      public var mc10:MovieClip;
      
      public var mc11:MovieClip;
      
      public var mc12:MovieClip;
      
      public var mc2:MovieClip;
      
      public var mc3:MovieClip;
      
      public var mc4:MovieClip;
      
      public var mc5:MovieClip;
      
      public var mc6:MovieClip;
      
      public var mc7:MovieClip;
      
      public var mc8:MovieClip;
      
      public var mc9:MovieClip;
      
      public var txtLev:TextField;
      
      public var txtName:TextField;
      
      public var txtNextLev:TextField;
      
      public var txtScore:TextField;
      
      private var currentLev:int;
      
      private var nextScore:int;
      
      private var curScore:int;
      
      private var gifts:Array;
      
      private var levelHelper:LevelHelper;
      
      private var bonusStates:Array;
      
      public var bonusState:Boolean;
      
      public function McLevel()
      {
         super();
         this.levelHelper = new LevelHelper();
      }
      
      public function setData() : void
      {
         SocketClient.instance.addEventListener(OccupationClient.cmdCheckLevelBar,this.onGetData);
         ProgressFullSprite.show();
         OccupationClient.instance.getLevelProcess(OccupationType.ANIMAL);
      }
      
      private function onGetData(param1:SocketClientEvent) : void
      {
         SocketClient.instance.removeEventListener(OccupationClient.cmdCheckLevelBar,this.onGetData);
         ProgressFullSprite.close();
         this.currentLev = this.levelHelper.getLevelByScore(param1.params.score);
         this.nextScore = this.levelHelper.getNextScore(param1.params.score);
         this.curScore = param1.params.score;
         this.gifts = String(param1.params.gift).split("#");
         this.initMc();
         visible = true;
      }
      
      private function onGoScene(param1:MouseEvent) : void
      {
         if(SceneManager.getInstance().loadedSceneInfo.sceneName != "petcard3scene")
         {
            SceneManager.getInstance().loadScene("petcard3scene");
         }
         else
         {
            ModalDialogManager.getInstance().clearAll();
         }
      }
      
      public function initMc() : void
      {
         TextField(this.txtScore).text = this.curScore.toString();
         TextField(this.txtLev).text = this.currentLev.toString();
         TextField(this.txtNextLev).text = this.nextScore.toString();
         if(this.currentLev >= 6 && this.currentLev < 9)
         {
            TextField(this.txtName).text = "动物小达人";
         }
         if(this.currentLev >= 9)
         {
            TextField(this.txtName).text = "动物狂热者";
         }
         if(this.currentLev >= 12)
         {
            TextField(this.txtName).text = "动物学家";
         }
         var _loc1_:int = 1;
         while(_loc1_ <= this.gifts.length)
         {
            if(_loc1_ <= this.currentLev)
            {
               MovieClip(getChildByName("light" + _loc1_)).gotoAndStop(2);
            }
            else
            {
               MovieClip(getChildByName("light" + _loc1_)).gotoAndStop(1);
            }
            _loc1_++;
         }
         this.bonusStates = [];
         _loc1_ = 0;
         while(_loc1_ < this.gifts.length)
         {
            DisplayUtil.clearFilters(MovieClip(getChildByName("mc" + (_loc1_ + 1))));
            TipsManager.getInstance().removeTips(MovieClip(getChildByName("mc" + (_loc1_ + 1))));
            if(_loc1_ + 1 <= this.currentLev)
            {
               if(this.gifts[_loc1_] == 0)
               {
                  TipsManager.getInstance().addTips(getChildByName("mc" + (_loc1_ + 1)) as MovieClip,"可以领取奖励");
                  getChildByName("mc" + (_loc1_ + 1)).addEventListener(MouseEvent.CLICK,this.getGift);
                  MovieClip(getChildByName("mc" + (_loc1_ + 1))).gotoAndStop(1);
                  this.bonusStates.push(true);
               }
               else if(this.gifts[_loc1_] == 1)
               {
                  MovieClip(getChildByName("mc" + (_loc1_ + 1))).gotoAndStop(2);
               }
            }
            else
            {
               MovieClip(getChildByName("mc" + (_loc1_ + 1))).gotoAndStop(1);
               DisplayUtil.applyGray(MovieClip(getChildByName("mc" + (_loc1_ + 1))));
               TipsManager.getInstance().addTips(MovieClip(getChildByName("mc" + (_loc1_ + 1))),"你的积分还不够领取这个奖励哦！");
            }
            _loc1_++;
         }
      }
      
      public function getGift(param1:MouseEvent) : void
      {
         MovieClip(param1.currentTarget).gotoAndStop(2);
         TipsManager.getInstance().removeTips(MovieClip(param1.currentTarget));
         MovieClip(param1.currentTarget).removeEventListener(MouseEvent.CLICK,this.getGift);
         var _loc2_:int = int(String(param1.currentTarget.name).substring(2));
         SocketClient.instance.addEventListener(OccupationClient.cmdTaskLevelBonus,this.levelResult);
         OccupationClient.instance.getLevelBonus(OccupationType.ANIMAL,_loc2_ - 1);
         ProgressFullSprite.show();
      }
      
      public function getBonus() : Boolean
      {
         var _loc1_:* = undefined;
         if(this.bonusStates != null)
         {
            for each(_loc1_ in this.bonusStates)
            {
               if(_loc1_ == true)
               {
                  return true;
               }
            }
            return false;
         }
         return this.bonusState;
      }
      
      private function levelResult(param1:SocketClientEvent) : void
      {
         SocketClient.instance.removeEventListener(OccupationClient.cmdTaskLevelBonus,this.levelResult);
         ProgressFullSprite.close();
         this.bonusStates.pop();
         var _loc2_:Boolean = this.getBonus();
         dispatchEvent(new ModuleEvent(BONUS_COUNT_CHANGE,{"bonus":_loc2_}));
         BonusHelper.bonusTips(0,param1.params.bn);
      }
   }
}

