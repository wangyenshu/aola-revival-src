package mmo.childsday
{
   // REBUILT childsday/childsdayservice (aola-revival): the 缤纷泡泡节 of June 2011 (its icon, the panel of its five
   // activities, the 小飞象's hide game count), decompiled from the era file and compiled again on its own art
   // (rebuild/build/all.sh); only where its icon goes changed (addIcon, placeIcon). HolidayExtension 74_7_*: server childsday.ts.
   import flash.display.DisplayObject;
   import flash.display.DisplayObjectContainer;
   import flash.display.InteractiveObject;
   import flash.display.MovieClip;
   import flash.display.SimpleButton;
   import flash.display.Sprite;
   import flash.events.MouseEvent;
   import mmo.common.AlignType;
   import mmo.common.ProgressFullSprite;
   import mmo.common.shareobject.LocalStore;
   import mmo.common.utils.tips.TipsManager;
   import mmo.common.utils.panel.modaldialog.ModalDialogManager;
   import mmo.framework.comm.SocketClient;
   import mmo.framework.comm.SocketClientEvent;
   import mmo.houseinterfaces.IHouseService;
   import mmo.interfaces.IChildsDayService;
   import mmo.interfaces.InitServiceEvent;
   import mmo.interfaces.ServiceContainer;
   import mmo.interfaces.icon.IIconService;
   import mmo.interfaces.material.IMaterialGetPanel;
   import mmo.interfaces.task.ITaskService;
   import mmo.loader.scheduler.ResScheduler;
   import mmo.play.scene.SceneManager;
   import mmo.play.scene.SceneManagerEvent;
   
   public class ChildsDayService extends Sprite implements IChildsDayService
   {
      
      private const cmd:String = "74_7_13";
      
      private const extName:String = "HolidayExtension";
      
      private var hideGameTimes:int;
      
      private var mc:MovieClip;
      
      private const hideAndSeakPlay:String = "74_7_12";
      
      private var isFirst:Boolean;
      
      private var iconAdded:Boolean;
      
      private const hideAndSeakTime:String = "74_7_11";
      
      public function ChildsDayService()
      {
         super();
      }
      
      private function onClickIcon(param1:MouseEvent) : void
      {
         ModalDialogManager.getInstance().addModalDialog(new ChildPanel());
      }
      
      private function loadPanel() : void
      {
         ProgressFullSprite.show();
         ResScheduler.getResource("childsday/childsres",function(param1:DisplayObject):void
         {
            var sp:DisplayObject = param1;
            ProgressFullSprite.close();
            ModalDialogManager.getInstance().addModalDialog(sp,AlignType.NONE);
            MovieClip(sp).addFrameScript(MovieClip(sp).totalFrames - 1,function():void
            {
               MovieClip(sp).stop();
               InteractiveObject(MovieClip(sp).btnget).addEventListener(MouseEvent.CLICK,onClickGift);
               mc = MovieClip(sp);
            });
         },"mmo.childsday.PanelMovie");
      }
      
      public function addTimes() : *
      {
         ++this.hideGameTimes;
         SocketClient.instance.sendXtMessage(this.extName,this.hideAndSeakPlay,{});
      }
      
      private function showIconMovie() : void
      {
         var fs:MovieClip = null;
         fs = new ChildIconMovie() as MovieClip;
         fs.addFrameScript(fs.totalFrames - 1,function():void
         {
            ModalDialogManager.getInstance().removeModalDialog(fs);
            addIcon();
         });
         ModalDialogManager.getInstance().addModalDialog(fs,AlignType.NONE);
      }
      
      public function init() : void
      {
         this.isFirst = true;
         SocketClient.instance.addEventListener(this.hideAndSeakTime,this.onGetTime);
         SocketClient.instance.sendXtMessage(this.extName,this.hideAndSeakTime,{});
         SceneManager.getInstance().addEventListener(SceneManagerEvent.SCENE_INITED,this.onSceneinit);
         this.dispatchEvent(new InitServiceEvent(InitServiceEvent.onInited,{}));
      }
      
      private function checktime() : Boolean
      {
         return true;
      }
      
      public function getHideGameTimes() : int
      {
         return this.hideGameTimes;
      }
      
      private function onGetResp(param1:SocketClientEvent) : void
      {
         if(param1.params.res)
         {
            this.loadPanel();
         }
      }
      
      private function onPanelClick(param1:MouseEvent) : void
      {
         var _loc2_:Sprite = DisplayObject(param1.target).parent as Sprite;
         ModalDialogManager.getInstance().removeModalDialog(_loc2_);
         this.showIconMovie();
      }
      
      private function onGetTime(param1:SocketClientEvent) : void
      {
         SocketClient.instance.removeEventListener(this.hideAndSeakTime,this.onGetTime);
         this.hideGameTimes = param1.params.res;
      }
      
      private function onClickGift(param1:MouseEvent) : void
      {
         var evt:MouseEvent = param1;
         ModalDialogManager.getInstance().removeModalDialog(this.mc);
         SocketClient.instance.sendXtMessage(this.extName,"74_7_8",{});
         ServiceContainer.instance.tryGetService(IMaterialGetPanel,function(param1:IMaterialGetPanel, param2:Object):void
         {
            param1.showPanel(0,713,1);
            param1.showPanel(0,731,1);
            param1.showPanel(2,162,601);
            param1.showGetMoneyAndExpPanel(601,601);
         });
      }
      
      private function addIcon() : void
      {
         // REVIVAL: the 2011 call was insert("childsday", icon, 1, "缤纷泡泡节"), on the bar of icons at the top right,
         // which this world does not draw (baseservice/iconservice of 2013 is lost: a stand-in). The icon stands in
         // 缤纷泡泡街 instead, the festival's street (RECONSTRUCTED place: placeIcon).
         this.iconAdded = true;
         this.placeIcon();
      }
      
      /** REVIVAL: the 缤纷泡泡节 icon in 缤纷泡泡街 (see addIcon), left of the 粽子's stage. */
      private function placeIcon() : void
      {
         var info:Object = SceneManager.getInstance().loadedSceneInfo;
         if(!this.iconAdded || info == null || info.sceneName != "hubblebubblestreet1" || info.scene == null)
         {
            return;
         }
         var fg:DisplayObjectContainer = info.scene.foreGround as DisplayObjectContainer;
         if(fg == null || fg.getChildByName("childsday") != null)
         {
            return;
         }
         var icon:MovieClip = new ChildIcon() as MovieClip;
         icon.name = "childsday";
         icon.x = 440;
         icon.y = 300;
         icon.buttonMode = true;
         icon.addEventListener(MouseEvent.CLICK,this.onClickIcon);
         TipsManager.getInstance().addTips(icon,"缤纷泡泡节");
         fg.addChild(icon);
      }
      
      private function onSceneinit(param1:SceneManagerEvent) : void
      {
         var evt:SceneManagerEvent = param1;
         var taskService:ITaskService = ServiceContainer.getService(ITaskService) as ITaskService;
         if(!taskService.isUserTaskFinish(150))
         {
            return;
         }
         if(this.isFirst)
         {
            this.tryAddIcon();
            this.isFirst = false;
         }
         this.placeIcon();
         ServiceContainer.instance.tryGetService("HouseService",function(param1:IHouseService, param2:Object):void
         {
            if(!checktime())
            {
               return;
            }
            if(!SceneManager.getInstance().loadedSceneInfo.inHouse || !param1.houseLoader.isMyHouse)
            {
               return;
            }
            SocketClient.instance.addEventListener(cmd,onGetResp);
            SocketClient.instance.sendXtMessage(extName,cmd,{});
         });
      }
      
      private function tryAddIcon() : void
      {
         var _loc2_:Sprite = null;
         var _loc1_:Boolean = LocalStore.getValue("ChildrenDayKey",SocketClient.instance.myUserName) as Boolean;
         if(_loc1_)
         {
            this.addIcon();
         }
         else
         {
            LocalStore.setValue("ChildrenDayKey",true,SocketClient.instance.myUserName);
            _loc2_ = new ChildLoginPanel() as Sprite;
            SimpleButton(_loc2_.getChildByName("btnClose")).addEventListener(MouseEvent.CLICK,this.onPanelClick);
            SimpleButton(_loc2_.getChildByName("btnOk")).addEventListener(MouseEvent.CLICK,this.onPanelClick);
            ModalDialogManager.getInstance().addModalDialog(_loc2_);
         }
      }
   }
}

