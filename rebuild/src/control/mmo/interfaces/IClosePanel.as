package mmo.interfaces
{
   /**
    * REVIVAL. The later interfaces' IClosePanel (not in the January 2013 library): a panel that can
    * be closed from outside. 吃货斑比's panel (activity130502/banbi/eat) and 小盾's (activity130718)
    * declare it; without it Flash does not make their class.
    */
   public interface IClosePanel
   {
      function closePanel():void;
   }
}
