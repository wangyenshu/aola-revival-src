package mmo.occupation.newOccupation.panel
{
   import flash.display.MovieClip;
   import flash.display.SimpleButton;
   import flash.events.MouseEvent;
   import flash.geom.Point;
   import mmo.common.DisplayUtil;
   import mmo.common.ProgressFullSprite;
   import mmo.common.dialog.NewDialog;
   import mmo.common.moudule.ModuleEvent;
   import mmo.common.user.UserInfo;
   import mmo.common.utils.panel.modaldialog.ModalDialogManager;
   import mmo.framework.comm.OccupationClient;
   import mmo.framework.comm.SocketClient;
   import mmo.framework.comm.SocketClientEvent;
   import mmo.houseinterfaces.IHouseService;
   import mmo.interfaces.ServiceContainer;
   import mmo.interfaces.ServiceNames;
   import mmo.interfaces.arrowguide.ArrowType;
   import mmo.interfaces.arrowguide.IArrowGuideService;
   import mmo.interfaces.occupation.IOccupationService;
   import mmo.interfaces.occupation.OccupationType;
   import mmo.occupation.newOccupation.ITaskPanel;
   import mmo.occupation.newOccupation.panel.util.MovePanel;
   import mmo.play.scene.SceneManager;
   import mmo.play.scene.SceneManagerEvent;
   
   public class McTask extends MovieClip implements ITaskPanel
   {
      
      public static const BONUS_COUNT_CHANGE:String = "bonus_count_change";
      
      public var btnBack:SimpleButton;
      
      public var btnGo_5:SimpleButton;
      
      public var btnNext:SimpleButton;
      
      private var process:Array;
      
      private var clickMc:MovieClip;
      
      private var canGet:Boolean = false;
      
      private var loadHelper:LoadHelper;
      
      private var bonusStates:Array;
      
      public var bonusState:Boolean;
      
      private var currentBase:int = 0;
      
      private var currentMax:int = 5;
      
      private var occupationService:IOccupationService;
      
      private var bonusMc:Array;
      
      private var movePanel:MovePanel;
      
      private var inited:Boolean;
      
      private var maskMc:MovieClip;
      
      private var mx:int;
      
      private var my:int;
      
      private var s:Array;
      
      private var sn:String;
      
      private var locIndex:int;
      
      private var locs:Array;
      
      public function McTask()
      {
         this.bonusMc = [];
         this.s = ["zoo","zoo","zoo","zoo","ecologicalpark","ecologicalpark","ecologicalpark","ecologicalpark","ecologicalpark","ecologicalpark","ecologicalpark","ecologicalpark","ecologicalpark","ecologicalpark","ecologicalpark","ecologicalpark","ecologicalpark","ecologicalpark","ecologicalpark","ecologicalpark","ecologicalpark","ecologicalpark","ecologicalpark","ecologicalpark","ecologicalpark","ecologicalpark","ecologicalpark","ecologicalpark","ecologicalpark","ecologicalpark","ecologicalpark","ecologicalpark","ecologicalpark","ecologicalpark","ecologicalpark","zoo","ecologicalpark"];
         this.locs = [new Point(250,250),new Point(197,480),null,new Point(197,480),new Point(290,170),new Point(290,170),new Point(290,170),new Point(290,170),new Point(290,170),new Point(290,170),new Point(290,170),new Point(290,170),new Point(290,170),new Point(290,170),new Point(290,170),new Point(290,170),new Point(290,170),new Point(670,200),new Point(670,200),new Point(670,200),new Point(670,200),new Point(670,200),new Point(670,200),new Point(670,200),new Point(670,200),new Point(670,200),new Point(670,200),new Point(670,200),new Point(670,200),new Point(670,200),new Point(140,170),new Point(140,170),new Point(140,170),new Point(140,170),new Point(520,220),null,null,null];
         super();
         this.inited = false;
         SimpleButton(getChildByName("btnGo_5")).addEventListener(MouseEvent.CLICK,function(param1:MouseEvent):void
         {
            ModalDialogManager.getInstance().clearAll();
            SceneManager.getInstance().loadScene("ecologicalpark");
         });
         this.occupationService = ServiceContainer.instance.getService(IOccupationService) as IOccupationService;
         SimpleButton(getChildByName("btnBack")).visible = false;
         SimpleButton(getChildByName("btnNext")).visible = false;
      }
      
      public function addLisToItem(param1:int) : void
      {
         var _loc2_:MovieClip = null;
         _loc2_ = MovieClip(getChildByName("mc" + param1));
         _loc2_.getChildByName("mcTs" + param1).addEventListener(MouseEvent.CLICK,this.onClick);
         _loc2_.setChildIndex(_loc2_.getChildByName("mcTs" + param1),_loc2_.numChildren - 1);
         _loc2_.getChildByName("btnGo_" + param1).addEventListener(MouseEvent.CLICK,this.gotoScene);
         MovieClip(_loc2_.getChildByName("mcTs" + param1)).gotoAndStop(1);
      }
      
      private function gotoScene(param1:MouseEvent) : void
      {
         var scene:int;
         var e:MouseEvent = param1;
         ModalDialogManager.getInstance().clearAll();
         scene = int(String(e.currentTarget.name).substring(6));
         this.locIndex = scene;
         this.sn = this.s[scene];
         if(this.sn == "zoo")
         {
            ProgressFullSprite.show();
            ServiceContainer.instance.tryGetService(ServiceNames.HouseService,function(param1:IHouseService, param2:Object):void
            {
               ProgressFullSprite.close();
               if(param1.houseLoader.isMyHouse)
               {
                  addArrrowByService();
               }
               else
               {
                  SceneManager.getInstance().addEventListener(SceneManagerEvent.SCENE_INITED,addArrow);
                  param1.houseLoader.loadHouse(UserInfo.userName,false,2);
               }
            });
            return;
         }
         if(this.sn != SceneManager.getInstance().loadedSceneInfo.sceneName)
         {
            SceneManager.getInstance().addEventListener(SceneManagerEvent.SCENE_INITED,this.addArrow);
            SceneManager.getInstance().loadScene(this.sn);
         }
         else
         {
            this.addArrrowByService();
         }
      }
      
      private function addArrow(param1:SceneManagerEvent) : void
      {
         var e:SceneManagerEvent = param1;
         SceneManager.getInstance().removeEventListener(SceneManagerEvent.SCENE_INITED,this.addArrow);
         if(this.sn == "zoo")
         {
            ServiceContainer.instance.tryGetService(ServiceNames.HouseService,function(param1:IHouseService, param2:Object):void
            {
               ProgressFullSprite.close();
               if(param1.houseLoader.isMyHouse)
               {
                  addArrrowByService();
               }
            });
            return;
         }
         if(this.sn == SceneManager.getInstance().loadedSceneInfo.sceneName)
         {
            this.addArrrowByService();
         }
      }
      
      private function addArrrowByService() : void
      {
         if(this.sn != SceneManager.getInstance().loadedSceneInfo.sceneName)
         {
            return;
         }
         var _loc1_:IArrowGuideService = ServiceContainer.getService(IArrowGuideService) as IArrowGuideService;
         _loc1_.removeTarget();
         if(Point(this.locs[this.locIndex]) != null)
         {
            _loc1_.registerTarget(Point(this.locs[this.locIndex]),false,true,ArrowType.ARROW_DOWN);
            SceneManager.getInstance().addEventListener(SceneManagerEvent.UNLOAD_SCENE,this.sceneUnload);
         }
      }
      
      private function sceneUnload(param1:SceneManagerEvent) : void
      {
         SceneManager.getInstance().removeEventListener(SceneManagerEvent.UNLOAD_SCENE,this.sceneUnload);
         var _loc2_:IArrowGuideService = ServiceContainer.getService(IArrowGuideService) as IArrowGuideService;
         _loc2_.removeTarget();
      }
      
      private function back(param1:MouseEvent) : void
      {
         if(this.movePanel.moveLeft())
         {
            DisplayUtil.clearFilters(this.btnBack);
            SimpleButton(this.btnBack).mouseEnabled = true;
            DisplayUtil.clearFilters(this.btnNext);
            SimpleButton(this.btnNext).mouseEnabled = true;
         }
         else
         {
            DisplayUtil.applyGray(this.btnBack);
            SimpleButton(this.btnBack).mouseEnabled = false;
         }
      }
      
      private function next(param1:MouseEvent) : void
      {
         if(this.movePanel.moveRight())
         {
            DisplayUtil.clearFilters(this.btnBack);
            SimpleButton(this.btnBack).mouseEnabled = true;
            DisplayUtil.clearFilters(this.btnNext);
            SimpleButton(this.btnNext).mouseEnabled = true;
         }
         else
         {
            DisplayUtil.applyGray(this.btnNext);
            SimpleButton(this.btnNext).mouseEnabled = false;
         }
      }
      
      public function setData() : void
      {
         if(this.inited)
         {
            ProgressFullSprite.close();
            this.visible = true;
         }
         else
         {
            this.getServiceDate();
         }
      }
      
      public function getServiceDate() : void
      {
         SocketClient.instance.addEventListener(OccupationClient.cmdGetAvocTask,this.onGetTaskData);
         OccupationClient.instance.getTaskProcess(OccupationType.ANIMAL);
         ProgressFullSprite.show();
      }
      
      private function onGetTaskData(param1:SocketClientEvent) : void
      {
         var callBackFunction:Function;
         var e:SocketClientEvent = param1;
         SocketClient.instance.removeEventListener(OccupationClient.cmdGetAvocTask,this.onGetTaskData);
         ProgressFullSprite.close();
         if(e.params.task != null && e.params.task != "")
         {
            this.process = String(e.params.task).split("#");
         }
         else
         {
            this.process = null;
         }
         callBackFunction = function():void
         {
            initMc();
         };
         if(this.loadHelper == null)
         {
            this.loadHelper = new LoadHelper(this,callBackFunction);
         }
         if(this.loadHelper.loaded)
         {
            this.initMc();
         }
         else
         {
            this.loadHelper.startLoad(this.process);
         }
         this.visible = true;
      }
      
      public function initMc() : void
      {
         var _loc1_:MovieClip = null;
         var _loc2_:int = 0;
         var _loc3_:int = 0;
         var _loc4_:int = 0;
         var _loc5_:int = 0;
         this.bonusStates = [];
         if(this.process != null)
         {
            _loc5_ = 0;
            while(_loc5_ < this.process.length)
            {
               _loc2_ = int(String(this.process[_loc5_]).split("=")[0]);
               _loc3_ = int(String(this.process[_loc5_]).split("=")[1]);
               _loc4_ = int(String(this.process[_loc5_]).split("=")[2]);
               _loc1_ = MovieClip(getChildByName("mc" + _loc3_));
               if(_loc2_ >= 0)
               {
                  MovieClip(_loc1_.getChildByName("mcTs" + _loc3_)).gotoAndStop(2);
               }
               else if(_loc2_ == -1)
               {
                  MovieClip(_loc1_.getChildByName("mcTs" + _loc3_)).gotoAndStop(1);
               }
               else if(_loc2_ == -2)
               {
                  MovieClip(_loc1_.getChildByName("mcTs" + _loc3_)).gotoAndStop(3);
                  this.bonusStates.push(true);
                  this.canGet = true;
               }
               else if(_loc2_ == -3)
               {
                  MovieClip(_loc1_.getChildByName("mcTs" + _loc3_)).gotoAndStop(4);
               }
               _loc5_++;
            }
         }
      }
      
      private function onClick(param1:MouseEvent) : void
      {
         var _loc4_:int = 0;
         var _loc2_:String = param1.currentTarget.name;
         this.clickMc = param1.currentTarget as MovieClip;
         var _loc3_:String = param1.target.name;
         _loc4_ = int(_loc2_.substring(4));
         if(_loc3_ == "btnApply")
         {
            if(this.canGet)
            {
               NewDialog.showMessage("请先领取奖励");
               return;
            }
            SocketClient.instance.addEventListener(OccupationClient.cmdReceiveTask,this.applyTaskResult);
            OccupationClient.instance.applyTask(OccupationType.ANIMAL,_loc4_);
         }
         else if(_loc3_ == "btnGift")
         {
            SocketClient.instance.addEventListener(OccupationClient.cmdGetTaskBonus,this.getGift);
            OccupationClient.instance.getBonus(OccupationType.ANIMAL);
         }
         else if(_loc3_ == "btnCancel")
         {
            OccupationClient.instance.cancelTask(OccupationType.ANIMAL);
            MovieClip(param1.currentTarget).gotoAndStop(1);
         }
      }
      
      private function applyTaskResult(param1:SocketClientEvent) : void
      {
         SocketClient.instance.removeEventListener(OccupationClient.cmdReceiveTask,this.applyTaskResult);
         if(param1.params.res == 1)
         {
            this.clickMc.gotoAndStop(2);
         }
         else if(param1.params.res == 2)
         {
            this.clickMc.gotoAndStop(3);
         }
         else if(this.clickMc.currentFrame == 1)
         {
            NewDialog.showFailMessage("任务进行中，不能再接取新的任务哦！");
         }
      }
      
      public function getBonus() : Boolean
      {
         if(this.bonusStates != null)
         {
            return this.bonusStates.length > 0;
         }
         return this.bonusState;
      }
      
      private function getGift(param1:SocketClientEvent) : void
      {
         SocketClient.instance.removeEventListener(OccupationClient.cmdGetTaskBonus,this.getGift);
         this.clickMc.gotoAndStop(4);
         this.bonusStates.pop();
         var _loc2_:Boolean = this.getBonus();
         dispatchEvent(new ModuleEvent(BONUS_COUNT_CHANGE,{"bonus":_loc2_}));
         this.canGet = false;
         BonusHelper.bonusTips(param1.params.state,param1.params.bn);
      }
   }
}

