package mmo.fbexchange
{
   import flash.display.MovieClip;
   import flash.display.SimpleButton;
   import flash.display.Sprite;
   import flash.events.Event;
   import flash.events.MouseEvent;
   import flash.text.TextField;
   import flash.utils.getTimer;
   import mmo.common.AlignType;
   import mmo.common.DisplayUtil;
   import mmo.common.ModalDialog;
   import mmo.common.ModalDialogEvent;
   import mmo.common.ProgressFullSprite;
   import mmo.common.dialog.NewDialog;
   import mmo.common.utils.panel.modaldialog.ModalDialogManager;
   import mmo.common.utils.tips.TipsManager;
   import mmo.framework.comm.PetClient;
   import mmo.framework.comm.SocketClient;
   import mmo.framework.comm.SocketClientEvent;
   import mmo.interfaces.ServiceContainer;
   import mmo.interfaces.material.item.IItemService;
   import mmo.interfaces.material.item.UserItem;
   import mmo.interfaces.pet.data.IPetDataService;
   import mmo.interfaces.pet.data.PetBriefInfo;
   import mmo.interfaces.pet.data.PetDataServiceEvent;
   import mmo.interfaces.pet.follow.IPetFollow;
   import mmo.loader.scheduler.ResScheduler;
   import mmo.revival.RLog;

   /**
    * 幻影冰宫's panel (初级 249 and 高级冰宫奖章 250), and 尤亚's evolution: 40 高级冰宫奖章 make
    * the first 亚比, 尤亚 (726) at Lv40 or more, 尤莱亚 (fbres/fbaixievolutionmovie of March 2012;
    * PetExtension2 54e_1 {pid, t: 1}). The film's end is watched frame by frame (the 2015 code put
    * a script on its last frame, which Ruffle does not run on a loaded film).
    */
   public class IcePalace extends Sprite
   {
      public var btnClose:SimpleButton;
      public var txt249:TextField;
      public var txt250:TextField;
      public var mckushite:SimpleButton;
      public var mcyouya:SimpleButton;
      public var iceBook:SimpleButton;
      public var btnevolution:SimpleButton;
      public var exchangeIcePalace_0:SimpleButton;
      public var exchangeIcePalace_1:SimpleButton;
      public var exchangeIcePalace_2:SimpleButton;
      public var exchangeIcePalace_3:SimpleButton;

      internal var panalManager:PanalManager;

      private static const EVOLVE_ITEMS:int = 40;
      private static const EVOLVE_LEVEL:int = 40;
      private static const YOUYA:int = 726;

      private var itemService:IItemService;
      private var petDataService:IPetDataService;
      private var btnEvolution:SimpleButton;
      private var myFirstPet:PetBriefInfo;
      private var film:MovieClip;
      private var filmStart:int;

      public function IcePalace()
      {
         super();
         panalManager = new PanalManager(this, [249, 250], {}, ["exchangeIcePalace_0", "exchangeIcePalace_1", "exchangeIcePalace_2",
            "exchangeIcePalace_3", "mckushite", "mcyouya"], "exchangeIcePalace_", "iceBook");
         btnEvolution = getChildByName("btnevolution") as SimpleButton;
         itemService = ServiceContainer.getService(IItemService) as IItemService;
         petDataService = ServiceContainer.getService(IPetDataService) as IPetDataService;
         updateEvolutionButton();
      }

      private function onClickEvolution(e:MouseEvent):void
      {
         if (!hasEnoughItem())
         {
            NewDialog.showFailMessage("你的高级冰宫奖章还不足够喔，通过幻影冰宫获得更多的奖章吧！");
            return;
         }
         var pets:Array = petDataService.getMyPets();
         if (pets == null || pets.length == 0)
         {
            NewDialog.showFailMessage("你的背包没有宠物哦，请带上尤亚再来进化吧！");
            return;
         }
         myFirstPet = pets[0];
         if (myFirstPet.raceId != YOUYA)
         {
            NewDialog.showFailMessage("需要先把尤亚设为主宠才能进化成尤莱亚喔！");
            return;
         }
         if (myFirstPet.level < EVOLVE_LEVEL)
         {
            NewDialog.showFailMessage("你的尤亚还没达到40级喔，请努力提升它的实力再来吧！");
            return;
         }
         NewDialog.getCofirmDialog("你确定要把尤亚进化为尤莱亚吗？进化后等级将变回1级喔！", function(d:ModalDialog):void
         {
            d.addEventListener(ModalDialogEvent.OK, onConfirm);
            d.show();
         }, null, NewDialog.getSucceedIcon());
      }

      private function onConfirm(e:ModalDialogEvent):void
      {
         ModalDialog(e.target).removeEventListener(ModalDialogEvent.OK, onConfirm);
         ProgressFullSprite.show();
         ResScheduler.getResource("fbres/fbaixievolutionmovie", function(content:MovieClip):void
         {
            ProgressFullSprite.close();
            film = content;
            filmStart = getTimer();
            ModalDialogManager.getInstance().addModalDialog(content, AlignType.NONE);
            content.gotoAndPlay(1);
            content.addEventListener(Event.ENTER_FRAME, watchFilm);
         }, "mmo.fbaixievolutionmovie.EvolutionMovieYou");
      }

      private function watchFilm(e:Event):void
      {
         // Its last frame, or (a film that stops short) half a minute.
         if (film.currentFrame < film.totalFrames && getTimer() - filmStart < 30000) return;
         film.removeEventListener(Event.ENTER_FRAME, watchFilm);
         film.stop();
         ModalDialogManager.getInstance().removeModalDialog(film);
         film = null;
         SocketClient.instance.addEventListener("54e_1", onEvolutionCallBack);
         SocketClient.instance.sendXtMessage("PetExtension2", "54e_1", {pid: myFirstPet.id, t: 1});
      }

      private function onEvolutionCallBack(e:SocketClientEvent):void
      {
         SocketClient.instance.removeEventListener("54e_1", onEvolutionCallBack);
         if (int(e.params.res) != 0)
         {
            NewDialog.showFailMessage(e.params.msg ? String(e.params.msg) : "进化失败了！");
            return;
         }
         updateEvolutionButton();
         var u:UserItem = itemService.getMyItemById(250);
         txt250.text = String(u == null ? 0 : u.quantity);
         petDataService.addEventListener(PetDataServiceEvent.RSPN_VIEW_SINGLE_PM, updatePetData);
         PetClient.instance.viewSinglePM(myFirstPet.id);
      }

      private function updatePetData(e:PetDataServiceEvent):void
      {
         petDataService.removeEventListener(PetDataServiceEvent.RSPN_VIEW_SINGLE_PM, updatePetData);
         try
         {
            if (petDataService.getCurFollowPetId() == myFirstPet.id)
            {
               var follow:IPetFollow = ServiceContainer.getService(IPetFollow) as IPetFollow;
               follow.setBackPackage();
               follow.setFollow(myFirstPet.id, petDataService.getPetByPetId(myFirstPet.id).viewId);
            }
         }
         catch (err:Error) { RLog.error("fbexchange: follow", err); }
      }

      private function updateEvolutionButton():void
      {
         btnEvolution.removeEventListener(MouseEvent.CLICK, onClickEvolution);
         if (!hasEnoughItem())
         {
            btnEvolution.enabled = false;
            DisplayUtil.applyGray(btnEvolution);
            TipsManager.getInstance().addTips(btnEvolution, "你还没有集齐让尤亚进化的奖章哦！");
         }
         else
         {
            btnEvolution.enabled = true;
            btnEvolution.filters = [];
            btnEvolution.addEventListener(MouseEvent.CLICK, onClickEvolution);
            TipsManager.getInstance().removeTips(btnEvolution);
         }
      }

      private function hasEnoughItem():Boolean
      {
         var u:UserItem = itemService.getMyItemById(250);
         return u != null && u.quantity >= EVOLVE_ITEMS;
      }
   }
}
