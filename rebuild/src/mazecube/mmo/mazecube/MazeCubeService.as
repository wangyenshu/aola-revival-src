package mmo.mazecube
{
   // REBUILT mazecube/mazecubemain (aola-revival): 魔方迷宫 of December 2012, decompiled from the era file and
   // compiled again on its own art (rebuild/build/all.sh). Changed: InitLevelStep and RandomCubeStep fill
   // their numbers and 方块 at once (Ruffle runs no first-frame script added to a film just made). The server
   // (MagicCubicExtension 90_*) is magiccube.ts.
   import flash.events.EventDispatcher;
   import mmo.common.dialog.NewDialog;
   import mmo.framework.comm.SocketClient;
   import mmo.framework.comm.SocketClientEvent;
   import mmo.interfaces.ServiceContainer;
   import mmo.interfaces.mazecube.IMazeCubeService;
   import mmo.interfaces.mazecube.MazeCubeEvent;
   import mmo.interfaces.team.ITeamService;
   import mmo.mazecube.client.MazeCubeClient;
   import mmo.mazecube.config.MazeCubeConfig;
   import mmo.mazecube.event.MazeLocalEvent;
   import mmo.mazecube.event.MazeLocalEventDispatcher;
   import mmo.mazecube.step.FinishStep;
   import mmo.mazecube.step.InitLevelStep;
   import mmo.mazecube.step.MissionStep;
   import mmo.mazecube.step.PlayCubeStep;
   import mmo.mazecube.step.RandomCubeStep;
   import mmo.mazecube.step.SelectTaskStep;
   import mmo.play.scene.SceneBase;
   import mmo.play.scene.SceneManager;
   import mmo.play.scene.SceneManagerEvent;
   
   public class MazeCubeService extends EventDispatcher implements IMazeCubeService
   {
      
      private var loadScene:SceneBase;
      
      private var teamService:ITeamService;
      
      private var nextStep:int = -1;
      
      private var mazeName:String;
      
      private const FB_NAME:String = "mazecube";
      
      private var currLevel:int = -1;
      
      private var isJoining:Boolean = false;
      
      public function MazeCubeService()
      {
         super();
         this.teamService = ServiceContainer.getService(ITeamService) as ITeamService;
      }
      
      public function joinMaze(param1:String, param2:int, param3:Object) : void
      {
         var inGroup:Boolean;
         var tempThis:MazeCubeService = null;
         var requestJoin:Function = null;
         var cause:String = null;
         var sceneName:String = param1;
         var level:int = param2;
         var param:Object = param3;
         if(this.isJoining || sceneName != this.FB_NAME)
         {
            return;
         }
         this.isJoining = true;
         this.currLevel = level;
         tempThis = this;
         inGroup = this.teamService.getMyTeam() == null;
         if(inGroup)
         {
            requestJoin = function(param1:SocketClientEvent):void
            {
               SocketClient.instance.removeEventListener(MazeCubeClient.cmdEnterMagicCubic,requestJoin);
               if(param1.params.suc)
               {
                  tempThis.isJoining = false;
                  SceneManager.getInstance().addEventListener(SceneManagerEvent.UNLOAD_SCENE,onUnloadScene);
                  tempThis.dispatchEvent(new MazeCubeEvent(MazeCubeEvent.ENTER_MAZE,{"succ":true}));
                  nextMaze(sceneName,tempThis.currLevel,{});
                  MazeMapHelper.instance.lockToolBar();
               }
               else
               {
                  tempThis.isJoining = false;
                  tempThis.currLevel = -1;
                  tempThis.mazeName = "";
                  tempThis.dispatchEvent(new MazeCubeEvent(MazeCubeEvent.ENTER_MAZE,{
                     "succ":false,
                     "cause":"server"
                  }));
               }
            };
            SocketClient.instance.addEventListener(MazeCubeClient.cmdEnterMagicCubic,requestJoin);
            MazeCubeClient.instance.enterMagicCubic(param.input);
         }
         else
         {
            tempThis.isJoining = false;
            cause = "group";
            tempThis.dispatchEvent(new MazeCubeEvent(MazeCubeEvent.ENTER_MAZE,{
               "succ":false,
               "cause":cause
            }));
         }
      }
      
      public function nextMaze(param1:String, param2:int, param3:Object) : void
      {
         this.currLevel = param2 > 1 ? param2 : 1;
         SceneManager.getInstance().addEventListener(SceneManagerEvent.TASK_SCENE_INITED,this.onTaskSceneInited);
         SceneManager.getInstance().loadFB(param1,this.FB_NAME,"魔方迷宫第" + param2 + "宫");
      }
      
      public function leaveMaze(param1:Object) : void
      {
         SceneManager.getInstance().removeEventListener(SceneManagerEvent.UNLOAD_SCENE,this.onUnloadScene);
         MazeMapHelper.instance.unlockToolBar();
         SceneManager.getInstance().loadScene("cubemansion");
         NewDialog.showMessage("敌人太强大了，让我们训练更厉害的亚比再来挑战吧！");
      }
      
      private function onPassSingleStep(param1:MazeLocalEvent) : void
      {
         var _loc2_:int = int(param1.params.step);
         if(_loc2_ == this.nextStep + 1 || Boolean(param1.params.force))
         {
            this.nextStep = _loc2_;
            switch(this.nextStep)
            {
               case MazeCubeConfig.PLAY_CUBE:
                  new PlayCubeStep(this.loadScene).show();
                  break;
               case MazeCubeConfig.RANDOM_CUBE:
                  new RandomCubeStep(this.currLevel);
                  break;
               case MazeCubeConfig.SELECT_TASK:
                  new SelectTaskStep().show();
                  break;
               case MazeCubeConfig.TASK_STEP:
                  new MissionStep(this.loadScene,param1.params.info,this.currLevel).show();
                  break;
               case MazeCubeConfig.LEVEL_FIN:
                  new FinishStep(this.loadScene,param1.params.next,this.currLevel).show();
            }
            return;
         }
         throw new Error("流程出错了，请联系开发人员！curr:" + this.nextStep + " ,step:" + _loc2_);
      }
      
      public function getMaxLevel() : int
      {
         return -1;
      }
      
      private function onTaskSceneInited(param1:SceneManagerEvent) : void
      {
         SceneManager.getInstance().removeEventListener(SceneManagerEvent.TASK_SCENE_INITED,this.onTaskSceneInited);
         this.loadScene = SceneManager.getInstance().loadedSceneInfo.scene as SceneBase;
         this.mazeName = SceneManager.getInstance().loadedSceneInfo.sceneName;
         this.nextStep = MazeCubeConfig.INIT_STEP;
         new InitLevelStep(this.loadScene,this.currLevel).show();
         MazeLocalEventDispatcher.getInstance().addEventListener(MazeLocalEvent.ON_PASS_STEP,this.onPassSingleStep);
      }
      
      private function onUnloadScene(param1:SceneManagerEvent) : void
      {
         if(this.mazeName == this.FB_NAME)
         {
            MazeLocalEventDispatcher.getInstance().removeEventListener(MazeLocalEvent.ON_PASS_STEP,this.onPassSingleStep);
         }
      }
   }
}

