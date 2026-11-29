package mmo.interfaces.pet.fight
{
   import flash.events.Event;

   /**
    * LATER: the later battle's event of a status taking hold (STATUS_EFFECT), which 红莲羽朱雀's battle
    * titles listen for (activity140912/rosefinchsuperevolutionfight: they do nothing with it). The
    * rebuilt battle screen sends none.
    */
   public class PetFightStateEvent extends Event
   {
      public static const STATUS_EFFECT:String = "PetFightStateEvent.STATUS_EFFECT";

      public var params:Object;

      public function PetFightStateEvent(type:String, params:Object = null, bubbles:Boolean = false, cancelable:Boolean = false)
      {
         super(type, bubbles, cancelable);
         this.params = params;
      }

      override public function clone():Event
      {
         return new PetFightStateEvent(type, params, bubbles, cancelable);
      }
   }
}
