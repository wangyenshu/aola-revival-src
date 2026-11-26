package mmo.play.petfight
{
   import flash.display.DisplayObject;
   import flash.events.EventDispatcher;
   import mmo.common.eventdispatcher.CommonEventDispatcher;
   import mmo.interfaces.IDispose;
   import mmo.interfaces.ServiceContainer;
   import mmo.interfaces.callback.FunCallInfo;
   import mmo.interfaces.pet.fight.IPetFight;
   import mmo.interfaces.pet.fight.PetFightEvent;

   /**
    * REVIVAL. The later play.swf's PetFightContext: a fight started (its view over the battle, the
    * later commonTitleView) and the call at its end with the PetFightEvent. executeHurtFight's later
    * damage fight is an ordinary one here.
    */
   public class PetFightContext extends EventDispatcher implements IDispose
   {
      protected var fightEndCall:FunCallInfo;
      private var fightView:DisplayObject;

      public function PetFightContext(fightEndCall:FunCallInfo)
      {
         super(null);
         this.fightEndCall = fightEndCall;
      }

      public function execute(type:int, canCatch:Boolean, fightObj:Object, view:DisplayObject = null):void
      {
         fightView = view;
         CommonEventDispatcher.instance.addEventListener(PetFightEvent.FIGHT_END, onFightEnd);
         CommonEventDispatcher.instance.addEventListener(PetFightEvent.ENTER_FIGHT_FAIL, onEnterFightFail);
         if (fightObj == null) fightObj = {};
         if (view != null) fightObj["commonTitleView"] = view;
         var svc:IPetFight = ServiceContainer.getService(IPetFight) as IPetFight;
         svc.startFight(type, canCatch, fightObj);
      }

      public function executeHurtFight(type:int, canCatch:Boolean, fightObj:Object, view:DisplayObject = null):void
      {
         execute(type, canCatch, fightObj, view);
      }

      protected function invokeFightCall(e:PetFightEvent):void
      {
         if (fightEndCall != null) fightEndCall.apply([e]);
      }

      private function onFightEnd(e:PetFightEvent):void
      {
         onEnterFightFail(null);
         invokeFightCall(e);
         if (fightView != null && fightView is IDispose)
         {
            IDispose(fightView).dispose();
            fightView = null;
         }
      }

      private function onEnterFightFail(e:PetFightEvent):void
      {
         dispose();
      }

      public function dispose():void
      {
         CommonEventDispatcher.instance.removeEventListener(PetFightEvent.FIGHT_END, onFightEnd);
         CommonEventDispatcher.instance.removeEventListener(PetFightEvent.ENTER_FIGHT_FAIL, onEnterFightFail);
      }
   }
}
