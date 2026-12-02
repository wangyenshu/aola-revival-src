package mmo.mazecube.step
{
   import flash.display.DisplayObject;
   import flash.display.MovieClip;
   import flash.display.Sprite;
   import flash.events.MouseEvent;
   import flash.ui.Mouse;
   import mmo.common.DisplayUtil;
   import mmo.common.ProgressFullSprite;
   import mmo.common.eventdispatcher.CommonEventDispatcher;
   import mmo.common.utils.bubble.BubbleTypes;
   import mmo.common.utils.bubble.BubbleUtil;
   import mmo.framework.comm.SocketClient;
   import mmo.framework.comm.SocketClientEvent;
   import mmo.interfaces.ServiceContainer;
   import mmo.interfaces.material.clothes.AvatarInfo;
   import mmo.interfaces.mazecube.IMazeCubeService;
   import mmo.interfaces.pet.data.PetClothesMap;
   import mmo.interfaces.pet.fight.IPetFight;
   import mmo.interfaces.pet.fight.PetFightEvent;
   import mmo.interfaces.pet.peticon.IPetIcon;
   import mmo.interfaces.pet.peticon.PetIconContainer;
   import mmo.loader.scheduler.ResScheduler;
   import mmo.mazecube.client.MazeCubeClient;
   import mmo.mazecube.config.MazeCubeConfig;
   import mmo.mazecube.helper.SomeHelper;
   import mmo.play.player.sceneplayer.ScenePlayer;
   import mmo.play.scene.SceneBase;
   import mmo.play.scene.SceneManager;
   
   public class MissionStep extends Sprite implements IMazeStep
   {
      
      private static const locX:Number = -10;
      
      private static const locY:Number = -70;
      
      private static const TALKS:Array = ["想闯过魔方迷宫，得先打败我！","我是魔方迷宫小守卫，来挑战我吧！","魔方迷宫只欢迎有实力的人，你是吗？","接受魔方迷宫的试炼，打败我吧！"];
      
      private var level:int;
      
      private var isHit:Boolean;
      
      private var param:Object;
      
      private var isLoadingTips:Boolean;
      
      private var itemCont:Sprite;
      
      private var fightIcon:Sprite;
      
      public function MissionStep(param1:SceneBase, param2:Object, param3:int)
      {
         super();
         this.param = param2;
         this.level = param3;
         this.itemCont = param1.foreGround.getChildByName("aureola") as Sprite;
         this.itemCont.mouseChildren = true;
         this.itemCont.mouseEnabled = true;
      }
      
      private function onFightEnd(param1:PetFightEvent) : void
      {
         var _loc2_:IMazeCubeService = null;
         CommonEventDispatcher.instance.removeEventListener(PetFightEvent.ENTER_FIGHT_FAIL,this.onEnterFightFailed);
         CommonEventDispatcher.instance.removeEventListener(PetFightEvent.FIGHT_END,this.onFightEnd);
         this.itemCont.removeEventListener(MouseEvent.CLICK,this.onClickPet);
         this.itemCont.buttonMode = false;
         this.itemCont.removeChildAt(0);
         if(param1.isWin)
         {
            this.notifyService("up");
         }
         else
         {
            _loc2_ = ServiceContainer.getService(IMazeCubeService) as IMazeCubeService;
            _loc2_.leaveMaze({});
         }
      }
      
      private function onEnterFightFailed(param1:PetFightEvent) : void
      {
         CommonEventDispatcher.instance.removeEventListener(PetFightEvent.ENTER_FIGHT_FAIL,this.onEnterFightFailed);
         CommonEventDispatcher.instance.removeEventListener(PetFightEvent.FIGHT_END,this.onFightEnd);
      }
      
      private function onClickPet(param1:MouseEvent) : void
      {
         param1.stopImmediatePropagation();
         CommonEventDispatcher.instance.addEventListener(PetFightEvent.FIGHT_END,this.onFightEnd);
         CommonEventDispatcher.instance.addEventListener(PetFightEvent.ENTER_FIGHT_FAIL,this.onEnterFightFailed);
         var _loc2_:IPetFight = ServiceContainer.getService(IPetFight) as IPetFight;
         _loc2_.fightInMagicCubic(this.param.index,this.param.petId,this.param.canCatch);
      }
      
      private function getPetInfo(param1:int) : ScenePlayer
      {
         var _loc2_:int = int(PetClothesMap.getClothesId(param1));
         var _loc3_:ScenePlayer = new ScenePlayer("mazecupe_pet" + param1);
         var _loc4_:AvatarInfo = new AvatarInfo();
         _loc4_.setAvatarInfoWithString(_loc2_.toString());
         _loc3_.setAvatar(_loc4_);
         return _loc3_;
      }
      
      private function onGetGift(param1:SocketClientEvent) : void
      {
         var _loc5_:Object = null;
         ProgressFullSprite.close();
         SocketClient.instance.removeEventListener(MazeCubeClient.cmdTakeEffect,this.onGetGift);
         var _loc2_:Array = param1.params.bn;
         var _loc3_:int = 0;
         var _loc4_:int = int(_loc2_.length);
         while(_loc3_ < _loc4_)
         {
            _loc5_ = _loc2_[_loc3_];
            if(_loc3_ == _loc4_ - 1)
            {
               SomeHelper.instance.showGainPanel(_loc5_.type,_loc5_.id,_loc5_.num,this.callBack);
            }
            else
            {
               SomeHelper.instance.showGainPanel(_loc5_.type,_loc5_.id,_loc5_.num);
            }
            _loc3_++;
         }
      }
      
      public function show() : void
      {
         switch(this.param.color)
         {
            case MazeCubeConfig.RED_COLOR:
               this.handleRed();
               break;
            case MazeCubeConfig.GREEN_COLOR:
               this.handleGreen();
               break;
            case MazeCubeConfig.BLUE_COLOR:
               this.handleBlue();
               break;
            case MazeCubeConfig.YELLOW_COLOR:
               this.handleYellow();
               break;
            case MazeCubeConfig.ORANGE_COLOR:
               this.handleOrange();
         }
      }
      
      private function notifyService(param1:String) : void
      {
         var _loc3_:int = 0;
         var _loc2_:IMazeCubeService = ServiceContainer.getService(IMazeCubeService) as IMazeCubeService;
         if(param1 == "up")
         {
            _loc3_ = this.level + 1;
         }
         else if(param1 == "down")
         {
            _loc3_ = this.level - 1;
         }
         _loc2_.nextMaze("mazecube",_loc3_,{});
      }
      
      private function handleFight(param1:Sprite) : void
      {
         param1.addEventListener(MouseEvent.CLICK,this.onClickPet);
      }
      
      private function handleRed() : void
      {
         var _loc1_:MovieClip = new LevelDown() as MovieClip;
         _loc1_.x = locX;
         _loc1_.y = locY;
         _loc1_.play();
         this.itemCont.addChildAt(_loc1_,0);
         MovieClip(this.itemCont.getChildByName("gg")).play();
         MazeCubeClient.instance.cmdTaskEffect(this.param.index,this.param.petId);
         this.handlePureLoad("down");
      }
      
      private function handlePureLoad(param1:String) : void
      {
         var next:String = param1;
         this.itemCont.mouseChildren = false;
         this.itemCont.buttonMode = true;
         this.itemCont.addEventListener(MouseEvent.CLICK,function(param1:MouseEvent):void
         {
            param1.stopImmediatePropagation();
            itemCont.buttonMode = false;
            notifyService(next);
         });
      }
      
      public function dispose() : void
      {
      }
      
      private function handleBlue() : void
      {
         var _loc1_:MovieClip = new GiftBag() as MovieClip;
         _loc1_.x = locX;
         _loc1_.y = locY;
         this.itemCont.addChildAt(_loc1_,0);
         MovieClip(this.itemCont.getChildByName("gg")).play();
         this.handleGift();
      }
      
      private function addPetBubble(param1:DisplayObject, param2:int, param3:int) : void
      {
         var _loc4_:int = Math.random() * TALKS.length;
         BubbleUtil.instance.addBubble(param1,[TALKS[_loc4_]],param2,param3,2,3,0,BubbleTypes.RIGHT_TOP);
      }
      
      private function showFightIcon() : void
      {
         if(!this.isHit)
         {
            return;
         }
         Mouse.hide();
         var _loc1_:Sprite = SceneManager.getInstance().loadedSceneInfo.scene.foreGround;
         if(!_loc1_.contains(this.fightIcon))
         {
            _loc1_.addChild(this.fightIcon);
         }
         this.fightIcon.startDrag(true);
      }
      
      private function overMouse(param1:MouseEvent) : void
      {
         var evt:MouseEvent = param1;
         this.isHit = true;
         if(this.fightIcon == null)
         {
            if(this.isLoadingTips)
            {
               return;
            }
            this.isLoadingTips = true;
            ResScheduler.getResource("pet/wildpetservice",function(param1:Sprite):void
            {
               fightIcon = param1;
               fightIcon.mouseEnabled = false;
               fightIcon.mouseChildren = false;
               showFightIcon();
            },"mmo.wildpet.FightIcon");
         }
         else
         {
            this.showFightIcon();
         }
      }
      
      private function callBack() : void
      {
         this.notifyService("up");
      }
      
      private function handleOrange() : void
      {
         var iPetIcon:IPetIcon = null;
         ServiceContainer.instance.tryGetService(IPetIcon,function(param1:IPetIcon, param2:Object):*
         {
            iPetIcon = param1;
            var _loc3_:PetIconContainer = iPetIcon.getPetIcon(param.petId);
            addPet(_loc3_);
         });
      }
      
      private function outMouse(param1:MouseEvent) : void
      {
         this.isHit = false;
         Mouse.show();
         if(this.fightIcon == null)
         {
            return;
         }
         this.fightIcon.stopDrag();
         DisplayUtil.stopAndRemove(this.fightIcon);
      }
      
      private function handleGift() : void
      {
         this.itemCont.mouseChildren = false;
         this.itemCont.buttonMode = true;
         this.itemCont.addEventListener(MouseEvent.CLICK,this.onClickGift);
      }
      
      private function onClickGift(param1:MouseEvent) : void
      {
         param1.stopImmediatePropagation();
         this.itemCont.removeEventListener(MouseEvent.CLICK,this.onClickGift);
         this.itemCont.buttonMode = false;
         this.itemCont.removeChildAt(0);
         ProgressFullSprite.show();
         SocketClient.instance.addEventListener(MazeCubeClient.cmdTakeEffect,this.onGetGift);
         MazeCubeClient.instance.cmdTaskEffect(this.param.index,this.param.petId);
      }
      
      private function handleGreen() : void
      {
         var _loc1_:MovieClip = new LevelUp() as MovieClip;
         _loc1_.x = locX;
         _loc1_.y = locY;
         _loc1_.play();
         this.itemCont.addChildAt(_loc1_,0);
         MovieClip(this.itemCont.getChildByName("gg")).play();
         MazeCubeClient.instance.cmdTaskEffect(this.param.index,this.param.petId);
         this.handlePureLoad("up");
      }
      
      private function handleYellow() : void
      {
         var iPetIcon:IPetIcon = null;
         ServiceContainer.instance.tryGetService(IPetIcon,function(param1:IPetIcon, param2:Object):*
         {
            iPetIcon = param1;
            var _loc3_:PetIconContainer = iPetIcon.getPetIcon(param.petId) as PetIconContainer;
            addPet(_loc3_);
         });
      }
      
      private function addPet(param1:Sprite) : void
      {
         MovieClip(this.itemCont.getChildByName("gg")).mouseChildren = false;
         MovieClip(this.itemCont.getChildByName("gg")).mouseEnabled = false;
         param1.mouseChildren = false;
         param1.addEventListener(MouseEvent.MOUSE_OVER,this.overMouse);
         param1.addEventListener(MouseEvent.MOUSE_OUT,this.outMouse);
         param1.x = locX;
         param1.y = locY + 40;
         this.itemCont.addChildAt(param1,0);
         MovieClip(this.itemCont.getChildByName("gg")).play();
         this.addPetBubble(param1,0,-param1.height - 50);
         this.handleFight(param1);
      }
   }
}

